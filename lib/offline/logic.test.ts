import { describe, expect, test } from 'vite-plus/test';
import {
	applyChange,
	countIn,
	keptRow,
	mergeWaiting,
	overflow,
	rowOverflow,
	rowsIn,
	waitingFor,
	type KeptRow
} from './logic';

const row = (id: string, receivedAt: number, flags: Partial<KeptRow> = {}): KeptRow => ({
	_id: id,
	publisherName: 'Alder & Oak',
	publisherVerified: true,
	title: `Promotion ${id}`,
	preheader: '',
	receivedAt,
	read: true,
	favorite: false,
	archived: false,
	test: false,
	...flags
});

describe('folders', () => {
	const rows = [
		row('a', 1),
		row('b', 3, { read: false }),
		row('c', 2, { archived: true, favorite: true }),
		row('d', 4, { favorite: true })
	];

	test('each folder shows its rows, newest first', () => {
		expect(rowsIn(rows, 'inbox').map((r) => r._id)).toEqual(['d', 'b', 'a']);
		expect(rowsIn(rows, 'unread').map((r) => r._id)).toEqual(['b']);
		expect(rowsIn(rows, 'favorites').map((r) => r._id)).toEqual(['d', 'c']);
		expect(rowsIn(rows, 'archive').map((r) => r._id)).toEqual(['c']);
		expect(countIn(rows, 'inbox')).toBe(3);
	});

	test('a change moves a row between folders', () => {
		const archived = applyChange(rows[0], { archived: true });
		expect(rowsIn([archived], 'inbox')).toEqual([]);
		expect(rowsIn([archived], 'archive')).toEqual([archived]);
	});
});

describe('waiting changes', () => {
	const server = (values: Record<string, boolean>) => (id: string, field: string) =>
		values[`${id}:${field}`];

	test('one waiting change per field of a change', () => {
		expect(waitingFor('a', { favorite: true, archived: false })).toEqual([
			{ key: 'a:favorite', deliveryId: 'a', field: 'favorite', value: true },
			{ key: 'a:archived', deliveryId: 'a', field: 'archived', value: false }
		]);
	});

	test('a later change to the same field replaces the earlier one', () => {
		const first = mergeWaiting([], waitingFor('a', { archived: true }), server({}));
		const second = mergeWaiting(first, waitingFor('a', { archived: false }), server({}));
		expect(second).toEqual([
			{ key: 'a:archived', deliveryId: 'a', field: 'archived', value: false }
		]);
	});

	test('putting a field back to the server value sends nothing', () => {
		const first = mergeWaiting(
			[],
			waitingFor('a', { favorite: true }),
			server({ 'a:favorite': false })
		);
		expect(first).toHaveLength(1);
		const undone = mergeWaiting(
			first,
			waitingFor('a', { favorite: false }),
			server({ 'a:favorite': false })
		);
		expect(undone).toEqual([]);
	});

	test('changes to other promotions and fields are kept', () => {
		const merged = mergeWaiting(
			waitingFor('a', { read: true }),
			waitingFor('b', { favorite: true }),
			server({})
		);
		expect(merged.map((w) => w.key)).toEqual(['a:read', 'b:favorite']);
	});
});

describe('limits', () => {
	test('drops the oldest saved promotions past the limit', () => {
		const promotions = [1, 5, 3, 4, 2].map((savedAt) => ({
			deliveryId: `p${savedAt}`,
			html: '',
			css: '',
			savedAt
		}));
		expect(overflow(promotions, 3).toSorted()).toEqual(['p1', 'p2']);
		expect(overflow(promotions, 10)).toEqual([]);
	});

	test('drops the oldest rows past the limit, but never a kept promotion', () => {
		const rows = [row('a', 1), row('b', 2), row('c', 3), row('d', 4)];
		expect(rowOverflow(rows, new Set(), 2)).toEqual(['a', 'b']);
		expect(rowOverflow(rows, new Set(['a']), 2)).toEqual(['b', 'c']);
		expect(rowOverflow(rows, new Set(), 10)).toEqual([]);
	});

	test('keeps only the fields the offline list shows', () => {
		const extra = { ...row('a', 1), labelIds: ['x'], publisherId: 'p' } as KeptRow;
		expect(Object.keys(keptRow(extra)).toSorted()).toEqual(Object.keys(row('a', 1)).toSorted());
	});
});
