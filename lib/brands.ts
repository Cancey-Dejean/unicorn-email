/** How many public emails a brand has, in words. */
export const emailCount = (count: number) =>
	count === 0 ? 'No public emails yet' : count === 1 ? '1 public email' : `${count} public emails`;
