// The team invite email (issue 69, design 21): who invited them, to which publisher, as what,
// and the link to join. Rendered to HTML by `convex/teamEmails.ts` and sent through Resend
// from invites@unicornemail.com, with no open or click tracking.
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

export type TeamInviteProps = {
	publisherName: string;
	inviterName: string;
	/** "As a designer you can make, edit and publish promotions, and see their reports." */
	roleSentence: string;
	joinUrl: string;
};

export const teamInviteSubject = ({ publisherName, inviterName }: TeamInviteProps) =>
	`${inviterName} invited you to ${publisherName}`;

const text = { color: '#525252', fontSize: '14px', lineHeight: '24px', margin: '0 0 16px' };
const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function TeamInvite(props: TeamInviteProps) {
	const { publisherName, inviterName, roleSentence, joinUrl } = props;
	return (
		<Html lang="en">
			<Head />
			<Preview>{teamInviteSubject(props)}</Preview>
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
						Join {publisherName} on Unicorn Email
					</Heading>
					<Text style={text}>
						{inviterName} invited you to their team. {roleSentence}
					</Text>
					<Section style={{ margin: '8px 0 24px' }}>
						<Button
							href={joinUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							Join the team
						</Button>
					</Section>
					<Text style={small}>Or paste this into your browser:</Text>
					<Text style={{ ...small, wordBreak: 'break-all' }}>{joinUrl}</Text>
					<Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
					<Text style={small}>
						The invite lasts 14 days. If you weren’t expecting it, ignore this email: nothing
						happens unless you join. Sent by Unicorn Email for {publisherName}.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default TeamInvite;
