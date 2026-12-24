// "Almost used up" (issue 78, design 36): which limit, how much of it, and what happens at it.
// Rendered by `convex/planEmails.ts` and sent through Resend.
import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Hr,
	Html,
	Preview,
	Section,
	Text
} from '@react-email/components';
import type { PlanKind } from '../convex/lib/plans';

export type PlanLimitNearProps = {
	publisherName: string;
	planName: string;
	kind: PlanKind;
	used: number;
	limit: number;
	/** The start of the month its sends are for, which may be a coming one. */
	month?: number;
	planUrl: string;
};

const count = (n: number) => n.toLocaleString('en-US');

function words({ kind, used, limit, month }: PlanLimitNearProps) {
	const of = `${count(used)} of ${count(limit)}`;
	if (kind === 'followers') {
		return {
			what: `has ${of} followers`,
			atLimit:
				'People can always follow you. Past the limit, your next send waits until you move to a larger plan.'
		};
	}
	if (kind === 'seats') {
		return {
			what: `has filled ${of} team seats`,
			atLimit:
				'Invites still waiting count too. Once every seat is taken, nobody else can be invited until one is free.'
		};
	}
	const name = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long' }).format(month);
	return {
		what: `has used ${of} sends for ${name}`,
		atLimit:
			'Scheduled sends count too. Once they are used up, the next one can wait for another month.'
	};
}

export const planLimitNearSubject = (props: PlanLimitNearProps) =>
	`${props.publisherName} ${words(props).what}`;

const text = { color: '#525252', fontSize: '14px', lineHeight: '24px', margin: '0 0 16px' };
const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function PlanLimitNear(props: PlanLimitNearProps) {
	const { publisherName, planName, planUrl } = props;
	const { what, atLimit } = words(props);
	return (
		<Html lang="en">
			<Head />
			<Preview>{`On the ${planName} plan. Nothing extra is charged.`}</Preview>
			<Body style={{ backgroundColor: '#f5f5f5', fontFamily: 'Helvetica, Arial, sans-serif' }}>
				<Container
					style={{
						backgroundColor: '#ffffff',
						borderRadius: '8px',
						margin: '32px auto',
						maxWidth: '480px',
						padding: '40px 32px',
						textAlign: 'center'
					}}
				>
					<Heading as="h1" style={{ color: '#171717', fontSize: '20px', margin: '0 0 16px' }}>
						{publisherName} {what}
					</Heading>
					<Text style={text}>
						The limit comes with the {planName} plan. {atLimit} Nothing extra is charged.
					</Text>
					<Section style={{ margin: '8px 0 24px' }}>
						<Button
							href={planUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							See your plan
						</Button>
					</Section>
					<Text style={small}>Or paste this into your browser:</Text>
					<Text style={{ ...small, wordBreak: 'break-all' }}>{planUrl}</Text>
					<Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
					<Text style={small}>You get this because you own {publisherName}.</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default PlanLimitNear;
