'use client';

// The top of the dashboard: followers as shadcn/ui's "Line Chart - Label" and promotions as its
// "Bar Chart - Custom Label", side by side. Each card's words say what its chart does, for anyone
// who can't see it.
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle
} from '@/components/ui/card';
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
	type ChartConfig
} from '@/components/ui/chart';
import { monthStart, type MonthCount } from '@/convex/lib/months';
import { formatCount } from '@/lib/studio';

const ink = { light: 'var(--chart-3)', dark: 'var(--chart-1)' };
const followersConfig = { count: { label: 'Followers', theme: ink } } satisfies ChartConfig;
const promotionsConfig = {
	count: { label: 'Promotions', theme: ink },
	label: { color: 'var(--background)' }
} satisfies ChartConfig;

/** Wide enough for the month's name inside the shortest bar. */
const shortestBar = 40;

const monthName = (month: string, style: 'short' | 'long' = 'short') =>
	new Date(monthStart(month)).toLocaleDateString('en-US', { month: style, timeZone: 'UTC' });

/** "July – December 2026", or with both years when they differ. */
function span(months: MonthCount[]) {
	const [first, last] = [months[0].month, months.at(-1)!.month];
	const [from, to] = [first.slice(0, 4), last.slice(0, 4)];
	if (first === last) return `${monthName(last, 'long')} ${to}`;
	return `${monthName(first, 'long')}${from === to ? '' : ` ${from}`} – ${monthName(last, 'long')} ${to}`;
}

const label = (value: unknown) => formatCount(Number(value));
const plural = (n: number, one: string) => `${formatCount(n)} ${n === 1 ? one : `${one}s`}`;

function change(months: MonthCount[]) {
	const before = months.at(-2);
	if (!before) return 'Counted by month from now on';
	const by = months.at(-1)!.count - before.count;
	if (by === 0) return 'The same as at the end of last month';
	return `${formatCount(Math.abs(by))} ${by > 0 ? 'more' : 'fewer'} than at the end of last month`;
}

function FollowersCard({ total, months }: { total: number; months: MonthCount[] }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2>Followers</h2>
				</CardTitle>
				<CardDescription>{span(months)}</CardDescription>
			</CardHeader>
			<CardContent>
				<ChartContainer config={followersConfig} className="aspect-auto h-52 w-full">
					<LineChart
						accessibilityLayer
						title="Followers by month"
						data={months}
						margin={{ top: 24, left: 24, right: 24 }}
					>
						<CartesianGrid vertical={false} />
						<XAxis
							dataKey="month"
							tickLine={false}
							axisLine={false}
							tickMargin={8}
							tick={{ fill: 'var(--muted-foreground)' }}
							tickFormatter={(month: string) => monthName(month)}
						/>
						<YAxis hide domain={[0, (max: number) => Math.max(max, 1)]} />
						<ChartTooltip
							cursor={false}
							content={
								<ChartTooltipContent
									indicator="line"
									labelFormatter={(_, [item]) => monthName(item.payload.month, 'long')}
								/>
							}
						/>
						{/* Not the example's `natural` curve, which dips below zero before a jump. */}
						<Line
							dataKey="count"
							type="monotone"
							stroke="var(--color-count)"
							strokeWidth={2}
							dot={{ fill: 'var(--color-count)' }}
							activeDot={{ r: 6 }}
						>
							<LabelList
								position="top"
								offset={12}
								className="fill-foreground"
								fontSize={12}
								formatter={label}
							/>
						</Line>
					</LineChart>
				</ChartContainer>
			</CardContent>
			<CardFooter className="flex-col items-start gap-2 text-sm">
				<p className="leading-none font-medium tabular-nums">{plural(total, 'follower')}</p>
				<p className="text-muted-foreground">{change(months)}</p>
			</CardFooter>
		</Card>
	);
}

/**
 * A month's name over the start of its bar or, with no bar to be on, beside its 0. It's the axis's
 * tick, not the bar's label as in the example: a month without promotions has no bar to label.
 */
function MonthTick(props: {
	y?: number | string;
	payload?: { value: string };
	months: MonthCount[];
}) {
	const row = props.months.find((m) => m.month === props.payload?.value);
	if (!row) return null;
	return (
		<text x={8} y={props.y} dominantBaseline="central" fontSize={12}>
			<tspan className={row.count ? 'fill-(--color-label)' : 'fill-muted-foreground'}>
				{monthName(row.month)}
			</tspan>
			{row.count ? null : (
				<tspan dx={8} className="fill-foreground">
					0
				</tspan>
			)}
		</text>
	);
}

function PromotionsCard({ months }: { months: MonthCount[] }) {
	const total = months.reduce((sum, m) => sum + m.count, 0);
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2>Promotions published</h2>
				</CardTitle>
				<CardDescription>{span(months)}</CardDescription>
			</CardHeader>
			<CardContent>
				<ChartContainer config={promotionsConfig} className="aspect-auto h-52 w-full">
					<BarChart
						accessibilityLayer
						title="Promotions published by month"
						data={months}
						layout="vertical"
						margin={{ right: 32 }}
					>
						<CartesianGrid horizontal={false} />
						<YAxis
							dataKey="month"
							type="category"
							mirror
							axisLine={false}
							tickLine={false}
							interval={0}
							tick={<MonthTick months={months} />}
						/>
						<XAxis
							dataKey="count"
							type="number"
							hide
							domain={[0, (max: number) => Math.max(max, 1)]}
						/>
						<ChartTooltip
							cursor={false}
							content={
								<ChartTooltipContent
									indicator="line"
									labelFormatter={(_, [item]) => monthName(item.payload.month, 'long')}
								/>
							}
						/>
						<Bar
							dataKey="count"
							fill="var(--color-count)"
							radius={4}
							minPointSize={(value) => (value ? shortestBar : 0)}
						>
							<LabelList
								dataKey="count"
								position="right"
								offset={8}
								className="fill-foreground"
								fontSize={12}
								formatter={label}
							/>
						</Bar>
					</BarChart>
				</ChartContainer>
			</CardContent>
			<CardFooter className="flex-col items-start gap-2 text-sm">
				<p className="leading-none font-medium tabular-nums">
					{plural(months.at(-1)!.count, 'promotion')} this month
				</p>
				<p className="text-muted-foreground">
					{formatCount(total)} in the last {months.length} months
				</p>
			</CardFooter>
		</Card>
	);
}

export function DashboardCharts({
	followers,
	followersByMonth,
	publishedByMonth
}: {
	followers: number;
	followersByMonth: MonthCount[];
	publishedByMonth: MonthCount[];
}) {
	return (
		<div className="mb-6 grid gap-4 md:grid-cols-2">
			<FollowersCard total={followers} months={followersByMonth} />
			<PromotionsCard months={publishedByMonth} />
		</div>
	);
}
