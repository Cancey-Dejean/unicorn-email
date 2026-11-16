// A stand-in QR code for the mock: a fixed pattern with the three corner squares. The real one
// would encode the follow link.
export function QrCode({ className }: { className?: string }) {
	const size = 25;
	const cells: [number, number][] = [];
	let seed = 7;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const corner = (x < 8 && y < 8) || (x > size - 9 && y < 8) || (x < 8 && y > size - 9);
			seed = (seed * 9301 + 49297) % 233280;
			if (!corner && seed / 233280 > 0.55) cells.push([x, y]);
		}
	}
	const finder = (x: number, y: number) => (
		<g key={`${x}-${y}`}>
			<rect x={x} y={y} width={7} height={7} className="fill-current" />
			<rect x={x + 1} y={y + 1} width={5} height={5} className="fill-white" />
			<rect x={x + 2} y={y + 2} width={3} height={3} className="fill-current" />
		</g>
	);
	return (
		<svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} aria-hidden className={className}>
			<rect x={-1} y={-1} width={size + 2} height={size + 2} className="fill-white" />
			{cells.map(([x, y]) => (
				<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} className="fill-current" />
			))}
			{finder(0, 0)}
			{finder(size - 7, 0)}
			{finder(0, size - 7)}
		</svg>
	);
}
