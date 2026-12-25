// Sent to a brand's owner, admins and moderators when readers report one of its promotions for
// something the brand can put right (design 38). It never says who reported it, or what they wrote.
// Rendered to HTML by `convex/moderationEmails.ts` and sent through Resend.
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
import { caseDays } from '../convex/lib/reportRouting';

export type CaseOpenedProps = {
	brand: string;
	/** The promotion's title. */
	title: string;
	reason: string;
	moderatorUrl: string;
};

export const caseOpenedSubject = ({ title }: CaseOpenedProps) => `A reader reported “${title}”`;

const text = { color: '#525252', fontSize: '14px', lineHeight: '24px', margin: '0 0 16px' };
const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function CaseOpened(props: CaseOpenedProps) {
	const { brand, title, reason, moderatorUrl } = props;
	return (
		<Html lang="en">
			<Head />
			<Preview>{`${reason}. You have ${caseDays} days to answer.`}</Preview>
			<Body style={{ backgroundColor: '#f5f5f5', fontFamily: 'Helvetica, Arial, sans-serif' }}>
				<Container
					style={{
						backgroundColor: '#ffffff',
						borderRadius: '8px',
						margin: '32px auto',
						maxWidth: '480px',
						padding: '40px 32px'
					}}
				>
					<Heading as="h1" style={{ color: '#171717', fontSize: '20px', margin: '0 0 16px' }}>
						A reader reported “{title}”
					</Heading>
					<Text style={text}>
						Their reason: {reason}. Put it right if you need to, then close the case and say what
						you did. If nobody closes it in {caseDays} days, it goes to Unicorn Email.
					</Text>
					<Section style={{ margin: '8px 0 24px' }}>
						<Button
							href={moderatorUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							Open Moderator
						</Button>
					</Section>
					<Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
					<Text style={small}>
						Reports are private, so we can’t tell you who sent it. You get this because you can
						answer reports for {brand}. We won’t email you again about this case.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default CaseOpened;
