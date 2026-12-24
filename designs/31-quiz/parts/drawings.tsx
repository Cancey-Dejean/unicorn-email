// Small drawings seen from above, standing in for the pictures a designer would upload: the four
// tables, and a picture for each answer. Not part of the design.

const wood = '#d9a86c';
const edge = '#8a5a2b';
const seat = '#a8a29e';

/** Chairs around each table, as the centre of each seat. */
const chairs: [number, number][][] = [
	[
		[60, 13],
		[36, 54],
		[84, 54]
	],
	[
		[46, 18],
		[60, 18],
		[74, 18],
		[46, 62],
		[60, 62],
		[74, 62]
	],
	[
		[34, 19],
		[52, 19],
		[70, 19],
		[88, 19],
		[34, 61],
		[52, 61],
		[70, 61],
		[88, 61]
	],
	[
		[20, 23],
		[40, 23],
		[60, 23],
		[80, 23],
		[100, 23],
		[20, 57],
		[40, 57],
		[60, 57],
		[80, 57],
		[100, 57]
	]
];

function Top({ table }: { table: number }) {
	const shape = { fill: wood, stroke: edge, strokeWidth: 1.5 };
	if (table === 0) return <circle cx={60} cy={40} r={20} {...shape} />;
	if (table === 1) return <rect x={36} y={26} width={48} height={28} rx={4} {...shape} />;
	if (table === 3) return <rect x={10} y={31} width={100} height={18} rx={2} {...shape} />;
	return (
		<>
			<rect x={24} y={27} width={50} height={26} rx={3} {...shape} />
			<rect
				x={74}
				y={27}
				width={24}
				height={26}
				rx={3}
				fill={wood}
				fillOpacity={0.35}
				stroke={edge}
				strokeWidth={1.5}
				strokeDasharray="3 2.5"
			/>
		</>
	);
}

function Chairs({ table }: { table: number }) {
	return chairs[table]!.map(([x, y]) => (
		<rect key={`${x} ${y}`} x={x - 5} y={y - 4} width={10} height={8} rx={2.5} fill={seat} />
	));
}

export function TableDrawing({
	table,
	chairs: withChairs,
	className
}: {
	table: number;
	chairs?: boolean;
	className?: string;
}) {
	return (
		<svg viewBox="0 0 120 80" aria-hidden className={className}>
			{withChairs && <Chairs table={table} />}
			<Top table={table} />
		</svg>
	);
}

/** Where each table stands in its room, and what else is in there. */
const rooms = [
	'M14 72V8h92M14 22h44V8M28 22V8M43 22V8',
	'M14 8h92v64H70M50 72H14z',
	'M14 8h92v64H14zM20 14h12v34H20zM84 72V56h22',
	'M6 8h108M6 72h108M6 8v12M114 8v12M6 60v12M114 60v12'
];
const places = [
	'translate(34 16) scale(.8)',
	'translate(18 12) scale(.7)',
	'translate(30 10) scale(.62)',
	'translate(18 12) scale(.7)'
];

/** The picture on one answer: chairs around a table, a room with a table in it, or a table top. */
export function AnswerDrawing({
	question,
	answer,
	className
}: {
	question: number;
	answer: number;
	className?: string;
}) {
	if (question !== 1)
		return <TableDrawing table={answer} chairs={question === 0} className={className} />;
	return (
		<svg viewBox="0 0 120 80" aria-hidden className={className}>
			<path d={rooms[answer]} fill="none" stroke={seat} strokeWidth={2} strokeLinejoin="round" />
			<g transform={places[answer]}>
				<Top table={answer} />
			</g>
		</svg>
	);
}
