'use client';

// The Publish panel from the chosen editor design (07, option 4) with its prepublish checks
// (issue 47): subject, preheader, one Checks row with a count, opened by Review checks, and
// Continue, which stays disabled while anything must be fixed or the draft isn't saved.
// Continue carries on in the same panel through when, confirm and status (design 08, option 3;
// issue 48). Publishing runs the checks again on the server, from the saved draft. An
// interactive draft (issue 77, design 29) gets three rows above the checks: Components, Static
// version, and HTML and CSS, from the same pure checks the server runs. A publisher that lists
// topics is first asked who it is for (issue 79, design 33): everyone, or by topic. A second
// subject turns the send into a test of the two (issue 79, design 34). For a series' next issue
// (issue 79, design 35) the same steps approve it for its own date, and Take back undoes that.
// A sent promotion changed since is first asked about (design 37): update the copy people have, or
// send it again, which goes on to the steps above.
// When the publisher's plan has no room for a send (issue 78, design 36), a dialog offers the ways
// on, with everything chosen here kept.
import { useAction, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import {
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CircleAlertIcon,
	CircleCheckIcon,
	HourglassIcon,
	OctagonXIcon,
	TriangleAlertIcon,
	type LucideIcon
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { TopicId } from '@/components/topics/topic-rows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import {
	countChecks,
	prepublishChecks,
	type Check,
	type CheckLevel,
	type CheckPlace
} from '@/convex/lib/checks';
import { interactivePrepublishChecks } from '@/convex/lib/interactive/publishChecks';
import { usesTailwind } from '@/convex/lib/tailwind';
import { eachOf, minimumEach, sameSubject } from '@/convex/lib/subjects';
import { maxPreheaderLength } from '@/convex/lib/templateLimits';
import type { PlanLimit } from '@/convex/lib/plans';
import { registry } from '@/lib/interactive/registry';
import { limitReached, planLimitOf } from '@/lib/plans';
import { atLabel, rateLimitRefusal } from '@/lib/rate-limits';
import { assetOrigin } from '@/lib/studio';
import { languageName } from '@/lib/template-source';
import { cn } from '@/lib/utils';
import {
	audienceOfCampaign,
	AudienceLine,
	CampaignStatus,
	ConfirmText,
	confirmTitle,
	defaultWhen,
	inputsOf,
	laterAt,
	stoppedNote,
	TestSend,
	WhenChoice,
	type Audience,
	type When
} from './publish-flow';
import { PlanNotice, PlanStop } from './plan/plan-stop';
import { UpdateChoice } from './update-sent';
import { PreviewDialog } from './lists/preview-dialog';
import { SubjectFields, type SubjectTest } from './subject-test';
import type { LivePreview } from './use-live-preview';
import type { TemplateEditor } from './use-template-editor';
import { VisibilityChoice, type Visibility } from './visibility';
import { WhoStep } from './who-step';

const levelInfo: Record<CheckLevel, { label: string; icon: LucideIcon; className: string }> = {
	blocking: { label: 'Must fix', icon: OctagonXIcon, className: 'text-destructive' },
	warning: {
		label: 'Worth fixing',
		icon: TriangleAlertIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	pass: {
		label: 'Passed',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	}
};
const levelOrder: CheckLevel[] = ['blocking', 'warning', 'pass'];

/** What a refused publish means, by error code. */
const refusals: Record<string, string> = {
	CHANGED: 'The draft changed while you were reviewing it. Go back and check it again.',
	CHECKS_FAILED: 'Something must be fixed first. Go back and review the checks.',
	NOT_PUBLISHED: 'It isn’t published now, so there is nothing to update. Send it instead.',
	ALREADY_PUBLISHING: 'This promotion is already going out.',
	PUBLISHER_INACTIVE: 'Your publisher can’t publish while it is suspended or waiting for approval.',
	INVALID: 'Check the subject, preheader and time, then try again.',
	TOPICS_CHANGED: 'Your publisher’s topics changed meanwhile. Go back and check who it’s for.',
	GROUP_TOO_SMALL:
		'It would now reach fewer than 10 people. Go back and add a topic, or choose Everyone.',
	TEST_TOO_SMALL: `Fewer than ${minimumEach} people would get each subject now. Go back and test on more followers, or send one subject.`,
	SERIES_DATE:
		'Its date has changed, or is less than a minute away. Close the panel and open it again.',
	SERIES_PAUSED: 'This series was paused, so nothing in it can be approved until it’s resumed.',
	WRONG_STATUS: 'Its status changed meanwhile. Close the panel and open it again.',
	NOT_AVAILABLE:
		'Interactive promotions are switched off, so this draft can’t be published or sent as a test.'
};

/** Why `error` refused the publish (`publish`) or the test send (`test`), for the panel. */
function refusalOf(error: unknown, kind: 'publish' | 'test', fallback: string) {
	if (!(error instanceof ConvexError)) return fallback;
	const limited = rateLimitRefusal(error);
	if (limited) return limited;
	const full = planLimitOf(error);
	// Only a reschedule says it here; publishing opens the dialog.
	if (full) {
		return `${limitReached(full)}. ${full.kind === 'sends' ? 'Choose a time in another month.' : 'It can still go out in the month it was scheduled for.'}`;
	}
	const data = error.data as { code?: string; limit?: number; retryAt?: number };
	if (data.code === 'RATE_LIMITED' && data.retryAt) {
		const when = atLabel(data.retryAt);
		return kind === 'publish'
			? `Your publisher has published ${data.limit} times in the last 24 hours. You can publish again ${when}.`
			: `You’ve sent ${data.limit} tests in the last hour. You can send another ${when}.`;
	}
	return (data.code && refusals[data.code]) ?? fallback;
}

/** How many places to list under one check before "and n more". */
const shownPlaces = 5;

function placeLabel(place: CheckPlace) {
	const where = `${languageName[place.language]}${place.line ? ` line ${place.line}` : ''}`;
	return `Go to ${where}: ${place.what}`;
}

function ChecksList({
	checks,
	onGoTo
}: {
	checks: Check[];
	onGoTo: (place: CheckPlace, check: Check) => void;
}) {
	return (
		<div className="space-y-4">
			{levelOrder.map((level) => {
				const info = levelInfo[level];
				const items = checks.filter((c) => c.level === level);
				return (
					<section key={level} aria-label={info.label}>
						<h3 className={cn('flex items-center gap-1.5 text-sm font-medium', info.className)}>
							<info.icon className="size-4" />
							{info.label}
							<span className="text-muted-foreground">{items.length}</span>
						</h3>
						<ul className="mt-1.5 space-y-2">
							{items.length === 0 ? <li className="text-sm text-muted-foreground">None.</li> : null}
							{items.map((check) => (
								<li key={check.id} className="text-sm">
									<p className="font-medium">{check.title}</p>
									<p className="text-muted-foreground">{check.detail}</p>
									{check.places.length ? (
										<ul className="mt-1 space-y-0.5">
											{check.places.slice(0, shownPlaces).map((place, index) => (
												<li key={index}>
													<Button
														variant="link"
														size="sm"
														className="h-auto max-w-full justify-start truncate p-0 text-xs"
														disabled={place.from === null}
														onClick={() => onGoTo(place, check)}
													>
														{placeLabel(place)}
													</Button>
												</li>
											))}
											{check.places.length > shownPlaces ? (
												<li className="text-xs text-muted-foreground">
													and {check.places.length - shownPlaces} more
												</li>
											) : null}
										</ul>
									) : null}
								</li>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

export function PublishPanel({
	editor,
	tailwind,
	templateId,
	publisherId,
	onGoTo,
	onShowStatic
}: {
	editor: TemplateEditor;
	tailwind: LivePreview['tailwind'];
	templateId: Id<'templates'>;
	publisherId: Id<'publishers'>;
	/** Selects a check's place in the code. */
	onGoTo: (place: CheckPlace) => void;
	/** Shows the static version's code, for a check about it (issue 77). */
	onShowStatic: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [checksOpen, setChecksOpen] = useState(false);
	const [stage, setStage] = useState<'review' | 'who' | 'when' | 'confirm'>('review');
	/** The designer chose to send it again, so the panel starts over instead of showing status. */
	const [again, setAgain] = useState(false);
	// Null until edited: the panel starts from the last published subject and preheader.
	const [subject, setSubject] = useState<string | null>(null);
	/** The second subject being tested, and how (issue 79); null for one subject. */
	const [test, setTest] = useState<SubjectTest | null>(null);
	const [preheader, setPreheader] = useState<string | null>(null);
	const [when, setWhen] = useState<When>(defaultWhen);
	// Null until chosen: the panel starts from the promotion's current choice.
	const [visibility, setVisibility] = useState<Visibility | null>(null);
	/** By topic rather than to everyone, and the topics picked (issue 79). */
	const [byTopic, setByTopic] = useState(false);
	const [pickedTopics, setPickedTopics] = useState<TopicId[]>([]);
	/** Set while Reschedule is choosing a new time for this scheduled campaign. */
	const [rescheduling, setRescheduling] = useState<Id<'campaigns'> | null>(null);
	const [publishing, setPublishing] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);
	/** The plan's limit that stopped the last try (issue 78). */
	const [stopped, setStopped] = useState<PlanLimit | null>(null);
	// One key per Publish request, kept until it is answered, so retrying after a lost
	// connection can't publish twice.
	const idempotencyKey = useRef<string | null>(null);
	// A Go to waits for the panel to finish closing, so the code can take focus.
	const goingTo = useRef<CheckPlace | 'static' | null>(null);
	const assets = useQuery(api.assets.list, open ? { publisherId } : 'skip');
	const info = useQuery(api.campaigns.forDraft, { templateId });
	const topicInfo = useQuery(api.topics.list, open ? { publisherId } : 'skip');
	const topics = topicInfo?.topics ?? [];
	// One removed meanwhile no longer counts.
	const about = topics.filter((t) => pickedTopics.includes(t._id));
	const aboutIds = about.map((t) => t._id);
	const reach = useQuery(
		api.topics.audience,
		open && byTopic && aboutIds.length > 0 ? { publisherId, topics: aboutIds } : 'skip'
	);
	const publish = useAction(api.campaigns.publish);
	const update = useAction(api.campaigns.update);
	const [previewing, setPreviewing] = useState(false);
	const retry = useMutation(api.campaigns.retry);
	const pause = useMutation(api.campaigns.pause);
	const resume = useMutation(api.campaigns.resume);
	const cancel = useMutation(api.campaigns.cancel);
	const reschedule = useMutation(api.campaigns.reschedule);
	const sendTest = useAction(api.campaigns.sendTest);
	const draft = editor.draft;

	// Checks need the publisher's images, and Tailwind's result for the CSS as it is now.
	const tailwindPending = draft !== null && usesTailwind(draft.css) && tailwind.css !== draft.css;
	// With the flag off the studio shows nothing interactive (issue 77); publishing then refuses.
	const interactive =
		editor.template?.interactiveAvailable === true ? draft?.interactive : undefined;
	const checkInputs =
		open && draft && assets && !tailwindPending
			? {
					html: draft.html,
					css: draft.css,
					compiledCss: tailwind.compiled,
					tailwindProblems: tailwind.problems,
					assets: { origin: assetOrigin, ids: new Set(assets.map((a) => a._id)) }
				}
			: null;
	const checks =
		checkInputs === null
			? null
			: interactive
				? interactivePrepublishChecks({ ...checkInputs, interactive, registry })
				: prepublishChecks(checkInputs);
	const count = checks ? countChecks(checks) : null;
	const saved = editor.status.kind === 'saved';
	const subjectText = subject ?? info?.subject ?? '';
	const preheaderText = preheader ?? info?.preheader ?? '';
	const visibilityChoice = visibility ?? info?.visibility ?? 'subscribers';

	const latest = info?.latest ?? null;
	/** The series this is the next issue of: its date is fixed, and publishing is approving. */
	const issue = info?.series;
	// A finished or rejected campaign's status gives way to publishing again; a stopped one to the
	// start. An issue's is shown above the draft instead.
	const sent = info?.sent ?? null;
	/** Changed since it was sent: update what people have, or send it again (design 37). */
	const asking =
		!issue &&
		sent !== null &&
		sent.draftChanged &&
		!again &&
		(latest?._id === sent._id || latest?.status === 'canceled');
	const showStatus =
		!issue &&
		!asking &&
		latest !== null &&
		latest.status !== 'canceled' &&
		rescheduling === null &&
		((latest.status !== 'published' && latest.status !== 'rejected') || !again);
	/** The time Later means, or null for Now. */
	const at = issue ? issue.at : when.when === 'later' ? laterAt(when) : null;
	/** Who the send being set up reaches; a reschedule keeps what was frozen with it. */
	const audience: Audience =
		rescheduling !== null && latest !== null && latest.topics
			? audienceOfCampaign(latest)
			: rescheduling === null && byTopic
				? { followers: reach?.total ?? 0, topics: about.map((t) => t.name) }
				: { followers: info?.followers ?? 0 };
	/** The topics picked were all removed, or its count dropped, since the who step. */
	const audienceGone = rescheduling === null && byTopic && !reach?.total;
	/** The subject test this send starts with; a reschedule keeps the one frozen with it. */
	const testing = rescheduling !== null ? latest?.test : (test ?? undefined);
	/** By topic it reaches fewer, perhaps too few on each subject. */
	const testTooSmall =
		rescheduling === null &&
		test !== null &&
		!audienceGone &&
		eachOf(audience.followers, test.share) < minimumEach;
	/** Why Continue can't go on from the when step yet. */
	const [whenWhy, setWhenWhy] = useState<string | null>(null);
	const incomplete = !issue && when.when === 'later' && at === null;

	const badge = !count
		? { text: 'Checking…', variant: 'secondary' as const }
		: count.blocking
			? { text: `${count.blocking} to fix`, variant: 'destructive' as const }
			: count.warning
				? {
						text: `${count.warning} ${count.warning === 1 ? 'warning' : 'warnings'}`,
						variant: 'secondary' as const
					}
				: { text: 'All passed', variant: 'secondary' as const };

	/** Why the draft itself can't go out yet, sent or as an update. */
	const notReady = !count
		? 'Checking…'
		: count.blocking
			? 'Fix what’s marked Must fix to continue.'
			: !saved
				? 'Continue once your changes are saved.'
				: null;
	const why =
		info === null
			? 'Start a promotion from this template to publish it.'
			: info === undefined || topicInfo === undefined
				? 'Checking…'
				: issue?.paused
					? 'Resume the series to approve this issue.'
					: (notReady ??
						(!subjectText.trim()
							? 'Add a subject to continue.'
							: test && !test.subject.trim()
								? 'Write subject B to continue, or remove it.'
								: test && sameSubject(test.subject, subjectText)
									? 'The two subjects are the same.'
									: null));

	/** The test send: null once it is in the designer's inbox, otherwise why not. */
	const sendTestToMe = async () => {
		try {
			await sendTest({
				templateId,
				version: editor.version,
				subject: subjectText,
				preheader: preheaderText
			});
			return null;
		} catch (error) {
			return refusalOf(error, 'test', 'Couldn’t send the test. Try again.');
		}
	};

	/** Publishes, or schedules for `scheduledFor`, what the panel holds. */
	const send = async (scheduledFor: number | undefined) => {
		idempotencyKey.current ??= crypto.randomUUID();
		await publish({
			templateId,
			version: editor.version,
			subject: subjectText,
			preheader: preheaderText,
			idempotencyKey: idempotencyKey.current,
			scheduledFor,
			visibility: visibilityChoice,
			topics: byTopic ? aboutIds : undefined,
			test: test ?? undefined
		});
		idempotencyKey.current = null;
		setAgain(false);
		// Approved, the panel gives way to Take back.
		if (issue) setOpen(false);
		// The next send starts from what this one said.
		setSubject(null);
		setTest(null);
		setVisibility(null);
		setByTopic(false);
		setPickedTopics([]);
		setStage('review');
	};

	/** What to say about a refused publish; null when the plan's dialog says it. */
	const refused = (error: unknown) => {
		// A refusal made nothing, so the next try is a new request.
		if (error instanceof ConvexError) idempotencyKey.current = null;
		const full = rescheduling ? null : planLimitOf(error);
		if (full) {
			setStopped(full);
			setOpen(false);
			return null;
		}
		return refusalOf(
			error,
			'publish',
			issue ? 'Couldn’t approve it. Try again.' : 'Couldn’t publish. Try again.'
		);
	};

	const confirm = async () => {
		setPublishing(true);
		setRefusal(null);
		try {
			if (rescheduling) {
				await reschedule({ campaignId: rescheduling, scheduledFor: at ?? undefined });
				setRescheduling(null);
				setStage('review');
			} else await send(at ?? undefined);
		} catch (error) {
			setRefusal(refused(error));
		} finally {
			setPublishing(false);
		}
	};

	if (issue && (latest?.status === 'scheduled' || latest?.status === 'review')) {
		return <TakeBack onTakeBack={() => cancel({ campaignId: latest._id })} />;
	}

	// Its update is with the admins; the line under the bar says so and takes it back.
	if (sent?.updateHeld) {
		return (
			<Button size="sm" disabled>
				<HourglassIcon /> In review
			</Button>
		);
	}

	/** The interactive rows, and the Checks row that opens the list. */
	const checkRows = (
		<>
			{interactive && checks ? <InteractiveRows checks={checks} /> : null}
			<div className="border-t">
				<button
					type="button"
					className="flex w-full items-center gap-2 px-4 py-3 text-start text-sm font-medium outline-none hover:bg-accent/60 focus-visible:bg-accent/60"
					aria-expanded={checksOpen}
					onClick={() => setChecksOpen(!checksOpen)}
				>
					Checks
					<Badge variant={badge.variant} className="ms-auto">
						{badge.text}
					</Badge>
					<ChevronRightIcon
						className={cn(
							'size-4 text-muted-foreground motion-safe:transition-transform rtl:rotate-180',
							checksOpen && 'rotate-90 rtl:rotate-90'
						)}
					/>
				</button>
				{checksOpen && checks ? (
					<div className="max-h-72 overflow-y-auto border-t px-4 py-3">
						<ChecksList
							checks={checks}
							onGoTo={(place, check) => {
								// A static version check's places are in that file.
								goingTo.current = check.id === 'static-version' ? 'static' : place;
								setOpen(false);
							}}
						/>
					</div>
				) : null}
			</div>
		</>
	);

	const panel = (
		<Popover
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (next || publishing) return;
				// Closing goes back to the start, which is also the way back from when and confirm.
				setStage('review');
				setAgain(false);
				setRescheduling(null);
				setRefusal(null);
				setVisibility(null);
				setByTopic(false);
				setPickedTopics([]);
			}}
			onOpenChangeComplete={(isOpen) => {
				if (isOpen || !goingTo.current) return;
				if (goingTo.current === 'static') onShowStatic();
				else onGoTo(goingTo.current);
				goingTo.current = null;
			}}
		>
			<PopoverTrigger render={<Button size="sm" />}>
				{issue ? 'Approve' : showStatus ? 'Status' : 'Publish'}
			</PopoverTrigger>
			<PopoverContent
				align="end"
				sideOffset={8}
				className="max-h-[calc(100svh-5rem)] w-96 max-w-[calc(100vw-1rem)] overflow-y-auto p-0"
				// After a Go to, focus goes to the code rather than back to Publish.
				finalFocus={() => goingTo.current === null}
			>
				{asking ? (
					<UpdateChoice
						sent={sent}
						why={notReady}
						onUpdate={async () => {
							try {
								await update({ templateId, version: editor.version });
								return null;
							} catch (error) {
								return refusalOf(error, 'publish', 'Couldn’t update it. Try again.');
							}
						}}
						onSendAgain={() => {
							setAgain(true);
							setStage('review');
						}}
					>
						{/* Only when there's something to look at: the choice is what matters here. */}
						{count && (count.blocking || count.warning) ? checkRows : null}
					</UpdateChoice>
				) : showStatus ? (
					<div className="p-4">
						<CampaignStatus
							campaign={latest}
							reportHref={`/studio/report/${info!.promotionId}`}
							actions={{
								publishChanges: () => {
									setAgain(true);
									setStage('review');
								},
								reschedule: () => {
									setRescheduling(latest._id);
									setWhen({
										when: 'later',
										...inputsOf(latest.scheduledFor ?? latest.startedAt)
									});
									setStage('when');
								},
								tryAgain: async () => {
									await retry({ campaignId: latest._id });
								},
								pause: async () => {
									await pause({ campaignId: latest._id });
								},
								resume: async () => {
									await resume({ campaignId: latest._id });
								},
								cancel: async () => {
									await cancel({ campaignId: latest._id });
								},
								preview: () => {
									setOpen(false);
									setPreviewing(true);
								}
							}}
						/>
					</div>
				) : stage === 'who' && topicInfo ? (
					<div className="grid max-h-[calc(100svh-9rem)] gap-4 overflow-y-auto p-4">
						<WhoStep
							topics={topics}
							followers={topicInfo.followers}
							byTopic={byTopic}
							onByTopic={setByTopic}
							about={aboutIds}
							onAbout={setPickedTopics}
							reach={reach}
							onContinue={() => setStage('when')}
						/>
					</div>
				) : stage === 'when' && info ? (
					<div className="grid gap-4 p-4">
						<div className="flex items-center gap-1">
							{rescheduling === null && (topics.length > 0 || byTopic) ? (
								<Button
									variant="ghost"
									size="icon-sm"
									className="-ms-2"
									aria-label="Back to who it’s for"
									onClick={() => setStage('who')}
								>
									<ChevronLeftIcon className="rtl:rotate-180" />
								</Button>
							) : null}
							<h2 className="text-base font-semibold">
								{issue ? `It goes out ${atLabel(issue.at)}` : 'When should it go out?'}
							</h2>
						</div>
						{issue ? null : (
							<WhenChoice
								value={when}
								onChange={(next) => {
									setWhen(next);
									setWhenWhy(null);
								}}
							/>
						)}
						{/* A reschedule changes only the time; visibility is changed from Promotions. */}
						{rescheduling ? null : (
							<VisibilityChoice value={visibilityChoice} onChange={setVisibility} />
						)}
						<AudienceLine {...audience} publisher={info.publisher} />
						<div className="flex items-center justify-between gap-3">
							{/* A reschedule sends what was frozen when it was scheduled, not the draft. */}
							{rescheduling ? <span /> : <TestSend onSend={sendTestToMe} />}
							<Button
								disabled={incomplete || audienceGone || testTooSmall}
								aria-describedby={whenWhy || testTooSmall ? 'publish-when-why' : undefined}
								onClick={() => {
									// The server refuses a time this soon too; say so before confirming.
									if (at !== null && at < Date.now() + 60_000) {
										setWhenWhy(
											issue
												? 'Its date is less than a minute away. The draft waits for the next one.'
												: 'Choose a time at least a minute from now.'
										);
									} else setStage('confirm');
								}}
							>
								Continue
							</Button>
						</div>
						{testTooSmall ? (
							<p id="publish-when-why" className="text-xs text-muted-foreground">
								With these topics, fewer than {minimumEach} people would get each subject. Go back
								and test on more followers, add a topic, or send one subject.
							</p>
						) : whenWhy ? (
							<p id="publish-when-why" role="alert" className="text-xs text-destructive">
								{whenWhy}
							</p>
						) : null}
					</div>
				) : stage === 'confirm' && info ? (
					<div className="grid gap-4 p-4">
						<h2 className="text-base font-semibold">
							{issue
								? `Approve for ${atLabel(issue.at)}?`
								: confirmTitle(at, testing !== undefined)}
						</h2>
						<ConfirmText
							audience={audience}
							at={at}
							test={testing}
							isPublic={!rescheduling && visibilityChoice === 'public'}
							issue={issue !== undefined}
						/>
						{refusal ? (
							<p role="alert" className="text-sm text-destructive">
								{refusal}
							</p>
						) : null}
						<div className="grid grid-cols-2 gap-2">
							<Button
								variant="secondary"
								disabled={publishing}
								onClick={() => {
									setRefusal(null);
									setStage('when');
								}}
							>
								Back
							</Button>
							<Button
								disabled={publishing || audienceGone || testTooSmall}
								onClick={() => void confirm()}
							>
								{issue
									? publishing
										? 'Approving…'
										: 'Approve'
									: at === null
										? publishing
											? testing
												? 'Starting…'
												: 'Publishing…'
											: testing
												? 'Start the test'
												: 'Publish now'
										: publishing
											? 'Scheduling…'
											: 'Schedule'}
							</Button>
						</div>
					</div>
				) : (
					<>
						<div className="grid gap-4 p-4">
							<div className="grid gap-1">
								<h2 className="text-base font-semibold">
									{issue ? 'Approve this issue' : 'Publish this promotion'}
								</h2>
								{interactive ? (
									<p className="text-sm text-muted-foreground">
										Readers get the interactive version where it can run, and the static version
										everywhere else.
									</p>
								) : null}
							</div>
							{info?.planLimit ? (
								<PlanNotice limit={info.planLimit} fixed={issue !== undefined} />
							) : null}
							{latest?.status === 'canceled' && !issue ? (
								<p className="text-sm text-muted-foreground">{stoppedNote(latest)}</p>
							) : null}
							{info ? (
								<>
									<SubjectFields
										subject={subjectText}
										onSubject={setSubject}
										test={test}
										onTest={setTest}
										followers={info.followers}
									/>
									<div className="grid gap-1.5">
										<Label htmlFor="publish-preheader">Preheader</Label>
										<Input
											id="publish-preheader"
											placeholder="One line shown beside the subject"
											value={preheaderText}
											maxLength={maxPreheaderLength}
											onChange={(event) => setPreheader(event.target.value)}
										/>
									</div>
								</>
							) : null}
						</div>
						{checkRows}
						<div className="grid gap-2 border-t p-4">
							<div className="grid grid-cols-2 gap-2">
								<Button variant="secondary" onClick={() => setChecksOpen(true)}>
									Review checks
								</Button>
								<Button
									disabled={why !== null}
									aria-describedby={why ? 'publish-why' : undefined}
									onClick={() => setStage(topics.length > 0 ? 'who' : 'when')}
								>
									Continue
								</Button>
							</div>
							{why ? (
								<p id="publish-why" className="text-xs text-muted-foreground">
									{why}
								</p>
							) : null}
						</div>
					</>
				)}
			</PopoverContent>
		</Popover>
	);
	return (
		<>
			{panel}
			{previewing && info ? (
				<PreviewDialog
					promotion={{
						_id: info.promotionId,
						title: info.subject,
						status: 'published',
						preview: undefined,
						draftId: templateId
					}}
					onClose={() => setPreviewing(false)}
				/>
			) : null}
			{stopped ? (
				<PlanStop
					limit={stopped}
					fixed={issue !== undefined}
					onSchedule={async (time) => {
						try {
							await send(time);
							setStopped(null);
							return null;
						} catch (error) {
							return refused(error);
						}
					}}
					onClose={() => setStopped(null)}
				/>
			) : null}
		</>
	);
}

/** An approved issue's one action, until it goes out. */
function TakeBack({ onTakeBack }: { onTakeBack: () => Promise<unknown> }) {
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	return (
		<>
			{failed ? (
				<span role="alert" className="text-xs text-destructive">
					Couldn’t take it back
				</span>
			) : null}
			<Button
				size="sm"
				variant="outline"
				disabled={busy}
				onClick={() => {
					setBusy(true);
					setFailed(false);
					void onTakeBack()
						.catch(() => setFailed(true))
						.finally(() => setBusy(false));
				}}
			>
				Take back
			</Button>
		</>
	);
}

/**
 * An interactive draft's three rows (design 29): Components, Static version, and everything else
 * as HTML and CSS. A row that blocks is counted in the Checks badge too.
 */
function InteractiveRows({ checks }: { checks: Check[] }) {
	const components = checks.find((c) => c.id === 'components');
	const staticVersion = checks.find((c) => c.id === 'static-version');
	const rest = checks.filter((c) => c.id !== 'components' && c.id !== 'static-version');
	const restCount = countChecks(rest);
	const rows = [
		{
			label: 'Components',
			level: components?.level ?? 'pass',
			text: components?.level === 'pass' ? components.title : (components?.title ?? '')
		},
		{
			label: 'Static version',
			level: staticVersion?.level ?? 'pass',
			text:
				staticVersion?.level === 'blocking' && staticVersion.title === 'Write a static version'
					? 'Required before publishing'
					: (staticVersion?.title ?? '')
		},
		{
			label: 'HTML and CSS',
			level: restCount.blocking ? 'blocking' : restCount.warning ? 'warning' : 'pass',
			text: restCount.blocking
				? `${restCount.blocking} to fix`
				: restCount.warning
					? `${restCount.warning} worth fixing`
					: 'Sanitized with no changes'
		}
	] as const;
	return (
		<ul aria-label="Interactive checks" className="grid grid-cols-1 gap-2 border-t px-4 py-3">
			{rows.map((row) => (
				<li key={row.label} className="flex items-start gap-2 text-sm [&>svg]:mt-0.5">
					{row.level === 'pass' ? (
						<CheckIcon aria-hidden className="size-4 shrink-0 text-emerald-600" />
					) : row.level === 'warning' ? (
						<TriangleAlertIcon
							aria-hidden
							className="size-4 shrink-0 text-amber-700 dark:text-amber-400"
						/>
					) : (
						<CircleAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />
					)}
					<span className="shrink-0 font-medium">{row.label}</span>
					<span className="sr-only">
						{row.level === 'pass'
							? 'passed'
							: row.level === 'warning'
								? 'worth fixing'
								: 'must fix'}
					</span>
					<span className="min-w-0 flex-1 pt-0.5 text-end text-xs text-balance wrap-anywhere text-muted-foreground">
						{row.text}
					</span>
				</li>
			))}
		</ul>
	);
}
