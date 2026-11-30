'use client';

// The studio editor's working copy and autosave (issue 42), on `templates.get` and the save
// mutations from issue 41.
//
// Edits stay in this hook and are autosaved shortly after typing stops, naming the version they
// started from. If someone else saved since, nothing is overwritten: the conflict is kept until
// the designer loads theirs or keeps their own over it. While there are no unsaved edits here,
// a newer copy saved elsewhere (another tab, a teammate, a restore) replaces what is on screen.
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import type { InteractiveDraft } from '@/lib/interactive/studio';
import { saveBlocker, type SaveBlocker } from '@/lib/template-source';

/** How long typing has to pause before an autosave. */
const autosaveDelay = 800;
/** How long to wait before trying again when a save fails for any other reason. */
const retryDelay = 5000;

/** The working copy. `interactive` is set for an interactive draft (issue 77). */
export type Source = { html: string; css: string; interactive?: InteractiveDraft };

/** The newer copy someone else saved, from a refused save. */
export type Theirs = Source & { version: number; updatedAt: number; updatedByName?: string };

export type SaveStatus =
	| { kind: 'saved' }
	| { kind: 'saving' }
	/** The draft can't be saved as it stands; the reason is shown above the code. */
	| { kind: 'blocked'; blocker: SaveBlocker }
	| { kind: 'conflict'; theirs: Theirs }
	/** A save failed for another reason (offline, for example) and will be tried again. */
	| { kind: 'error' };

type Result = { status: 'saved'; version: number } | { status: 'conflict'; theirs: Theirs };

/** How a save, a saved version or a restore went. */
export type Outcome = 'saved' | 'conflict' | 'blocked' | 'failed';

const sameInteractive = (a?: InteractiveDraft, b?: InteractiveDraft) =>
	a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const same = (a: Source, b: Source) =>
	a.html === b.html && a.css === b.css && sameInteractive(a.interactive, b.interactive);
const copyOf = (source: Source): Source => ({
	html: source.html,
	css: source.css,
	interactive: source.interactive
});
const blockerOf = (source: Source) => saveBlocker(source.html, source.css, source.interactive);

/**
 * What a write sends for `interactive`: left out while it is as last saved, so the server keeps
 * its own, or the new value, with null for a draft made static again.
 */
function interactiveToSend(current: Source, saved: Source | null) {
	return saved && sameInteractive(current.interactive, saved.interactive)
		? undefined
		: (current.interactive ?? null);
}

export function useTemplateEditor(templateId: string) {
	const id = templateId as Id<'templates'>;
	const server = useQuery(api.templates.get, { templateId });
	const autosaveMutation = useMutation(api.templates.autosave);
	const saveMutation = useMutation(api.templates.save);
	const restoreMutation = useMutation(api.templates.restore);

	/** What is in the editor. Null until the template has loaded. */
	const [draft, setDraft] = useState<Source | null>(null);
	/** The server's copy at `base`, the version `draft` was started from. */
	const [saved, setSaved] = useState<Source | null>(null);
	const [base, setBaseState] = useState(0);
	const [conflict, setConflict] = useState<Theirs | null>(null);
	const [failed, setFailed] = useState(false);
	const [busy, setBusy] = useState(false);

	// Writes run one at a time, in order, and each reads the version the previous one left.
	const baseRef = useRef(0);
	const setBase = (version: number) => {
		baseRef.current = version;
		setBaseState(version);
	};
	const queue = useRef<Promise<unknown>>(Promise.resolve());
	const draftRef = useRef(draft);
	const savedRef = useRef(saved);
	useEffect(() => {
		draftRef.current = draft;
		savedRef.current = saved;
	});

	const dirty = draft !== null && saved !== null && !same(draft, saved);
	const blocker = dirty && draft ? blockerOf(draft) : null;

	// Take the server's copy when it first loads, and whenever it moves past ours while there
	// is nothing unsaved here to lose. Versions only grow, so an older copy still in flight from
	// before our own save is never taken. Done while rendering, so the stale copy never shows.
	if (server && !busy && !conflict && (draft === null || (!dirty && server.version > base))) {
		const copy = copyOf(server);
		setDraft(copy);
		setSaved(copy);
		setBaseState(server.version);
	}
	useEffect(() => {
		baseRef.current = base;
	}, [base]);

	/**
	 * Queues one write. `run` gets the version to name; `wrote` is the copy it sends, which
	 * becomes the saved copy. A restore sends none: its copy arrives through `templates.get`.
	 */
	const write = useCallback(
		(run: (expectedVersion: number) => Promise<Result>, wrote: Source | null) => {
			const task = queue.current.then(async (): Promise<Outcome> => {
				setBusy(true);
				try {
					const result = await run(baseRef.current);
					if (result.status === 'conflict') {
						setConflict(result.theirs);
						return 'conflict';
					}
					if (wrote) {
						setBase(result.version);
						setSaved(wrote);
					}
					setFailed(false);
					return 'saved';
				} catch (error) {
					console.error('Could not save the template', error);
					setFailed(true);
					return 'failed';
				} finally {
					setBusy(false);
				}
			});
			queue.current = task;
			return task;
		},
		[]
	);

	/** Autosaves what is on screen now. */
	const flush = useCallback(async (): Promise<Outcome> => {
		const current = draftRef.current;
		if (current === null || blockerOf(current)) return 'blocked';
		const interactive = interactiveToSend(current, savedRef.current);
		return await write(
			(expectedVersion) =>
				autosaveMutation({
					templateId: id,
					expectedVersion,
					html: current.html,
					css: current.css,
					interactive
				}),
			current
		);
	}, [autosaveMutation, id, write]);

	// Autosave once typing pauses; after a failure, try again a little later.
	useEffect(() => {
		if (!dirty || blocker || conflict || busy) return;
		const timer = setTimeout(() => void flush(), failed ? retryDelay : autosaveDelay);
		return () => clearTimeout(timer);
	}, [draft, dirty, blocker, conflict, busy, failed, flush]);

	const status: SaveStatus = conflict
		? { kind: 'conflict', theirs: conflict }
		: blocker
			? { kind: 'blocked', blocker }
			: failed
				? { kind: 'error' }
				: dirty || busy
					? { kind: 'saving' }
					: { kind: 'saved' };

	return {
		template: server,
		draft,
		/** The server version the draft on screen started from: what it is, once saved. */
		version: base,
		status,
		setHtml: (html: string) => setDraft((d) => (d ? { ...d, html } : d)),
		setCss: (css: string) => setDraft((d) => (d ? { ...d, css } : d)),
		/** Changes the components and static version; returning undefined makes the draft static. */
		setInteractive: (
			change: (current: InteractiveDraft | undefined) => InteractiveDraft | undefined
		) => setDraft((d) => (d ? { ...d, interactive: change(d.interactive) } : d)),
		flush,

		/** Saves what is on screen as a named revision in the history. */
		saveVersion: async (note: string): Promise<Outcome> => {
			const current = draftRef.current;
			if (conflict) return 'conflict';
			if (current === null || blockerOf(current)) return 'blocked';
			const interactive = interactiveToSend(current, savedRef.current);
			return await write(
				(expectedVersion) =>
					saveMutation({
						templateId: id,
						expectedVersion,
						note,
						html: current.html,
						css: current.css,
						interactive
					}),
				current
			);
		},

		/** Makes an old revision the working copy, after saving what is on screen. */
		restore: async (revisionId: Id<'templateRevisions'>): Promise<Outcome> => {
			if (conflict) return 'conflict';
			if (dirty) {
				const saved = await flush();
				if (saved !== 'saved') return saved;
			}
			return await write(
				(expectedVersion) => restoreMutation({ templateId: id, revisionId, expectedVersion }),
				null
			);
		},

		/** Conflict: drop the edits here and continue from their copy. */
		loadTheirs: () => {
			if (!conflict) return;
			const copy = copyOf(conflict);
			setDraft(copy);
			setSaved(copy);
			setBase(conflict.version);
			setConflict(null);
		},

		/** Conflict: keep the edits here; the next autosave writes them over their copy. */
		keepMine: () => {
			if (!conflict) return;
			setSaved(copyOf(conflict));
			setBase(conflict.version);
			setConflict(null);
		}
	};
}

export type TemplateEditor = ReturnType<typeof useTemplateEditor>;
