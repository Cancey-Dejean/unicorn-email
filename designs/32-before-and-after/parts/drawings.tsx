// Two drawings of the same table in the same room, standing in for the photos a designer would
// upload: worn and stained, then sanded and oiled. Not part of the design.

const old = {
	wall: '#d9d6cf',
	floor: '#aaa49a',
	board: '#9a938a',
	top: '#a39482',
	edge: '#7d7062',
	leg: '#85786a',
	line: '#6d6154'
};
const restored = {
	wall: '#f1e6d6',
	floor: '#c9a37c',
	board: '#b68d65',
	top: '#d9a05f',
	edge: '#b47838',
	leg: '#c08544',
	line: '#8a5a2b'
};

export function TablePicture({
	side,
	className
}: {
	side: 'before' | 'after';
	className?: string;
}) {
	const c = side === 'before' ? old : restored;
	return (
		<svg
			viewBox="0 0 400 300"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden
			className={className}
		>
			<rect width={400} height={300} fill={c.wall} />
			<rect y={196} width={400} height={104} fill={c.floor} />
			<path d="M0 196h400M0 226h400M0 262h400" stroke={c.board} strokeWidth={2} />
			<path
				d="M70 196v30M210 196v30M330 196v30M140 226v36M280 226v36"
				stroke={c.board}
				strokeWidth={2}
			/>
			{/* the window behind */}
			<g
				fill={side === 'before' ? '#c5cbcc' : '#cfe3ea'}
				stroke={side === 'before' ? '#bdb8ae' : '#fffaf2'}
				strokeWidth={5}
			>
				<rect x={250} y={22} width={92} height={82} />
				<path d="M296 22v82M250 63h92" />
			</g>
			{/* legs, then the top seen slightly from above */}
			<ellipse cx={200} cy={268} rx={160} ry={11} fill="#000" opacity={0.12} />
			<g fill={c.leg} stroke={c.line} strokeWidth={1.5}>
				<path d="M104 160h13l-3 82h-8zM283 160h13l-2 82h-8z" opacity={0.8} />
				<path d="M58 176h18l-4 92H62zM324 176h18l-4 92h-10z" />
			</g>
			<path d="M92 134h216l48 36H44z" fill={c.top} stroke={c.line} strokeWidth={1.5} />
			<path d="M44 170h312v13H44z" fill={c.edge} stroke={c.line} strokeWidth={1.5} />
			<path
				d="M80 143h240M68 152h264M56 161h288"
				stroke={c.line}
				strokeWidth={0.8}
				opacity={0.45}
			/>
			{side === 'before' ? (
				<>
					<g fill="none" stroke="#e2dace" strokeLinecap="round">
						<ellipse cx={150} cy={151} rx={17} ry={6} strokeWidth={2.2} opacity={0.8} />
						<ellipse cx={168} cy={158} rx={17} ry={6} strokeWidth={1.8} opacity={0.6} />
						<path
							d="M210 142l44 14M222 140l40 12M262 162l34-11M96 158l26-9M300 146l14 14"
							strokeWidth={1.6}
						/>
					</g>
					<ellipse cx={268} cy={147} rx={20} ry={6} fill="#4d4238" opacity={0.45} />
					<path d="M338 170h19v13h-9z" fill={c.floor} />
					<path d="M186 183l5-7 4 7M92 183l3-6 5 6" fill="#5d5147" />
				</>
			) : (
				<>
					<path d="M118 140h70l-22 24H88z" fill="#fff" opacity={0.2} />
					<g>
						<ellipse cx={200} cy={150} rx={19} ry={5} fill="#000" opacity={0.15} />
						<path
							d="M200 118c-4-22-12-30-22-38M200 118c1-24 3-34 9-46M200 118c5-16 14-24 26-28"
							fill="none"
							stroke="#5b7a4a"
							strokeWidth={2.5}
						/>
						<g fill="#6f9159">
							<ellipse cx={177} cy={78} rx={11} ry={6} transform="rotate(35 177 78)" />
							<ellipse cx={210} cy={68} rx={6} ry={12} />
							<ellipse cx={229} cy={88} rx={12} ry={6} transform="rotate(-18 229 88)" />
							<ellipse cx={189} cy={97} rx={9} ry={5} transform="rotate(45 189 97)" />
						</g>
						<path
							d="M188 116h24l4 24c0 13-32 13-32 0z"
							fill="#f7f3ec"
							stroke="#cfc4b2"
							strokeWidth={1.5}
						/>
					</g>
				</>
			)}
		</svg>
	);
}
