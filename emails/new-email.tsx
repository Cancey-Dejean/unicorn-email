// "New email from Alder & Oak": one promotion arrived in the follower's inbox. Who it's from, its
// name and a link to read it; nothing of the promotion itself. For followers who chose an email
// each time. Rendered by `convex/notificationSender.ts` and sent through Resend, with no open or
// click tracking.
import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Hr,
	Html,
	Link,
	Preview,
	Section,
	Text
} from '@react-email/components';

export type NewEmailProps = {
	publisherName: string;
	/** The promotion's name, as the inbox lists it. */
	title: string;
	/** Opens it in the inbox. */
	readUrl: string;
	settingsUrl: string;
	unsubscribeUrl: string;
};

export const newEmailSubject = ({ publisherName }: Pick<NewEmailProps, 'publisherName'>) =>
	`New email from ${publisherName}`;

const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function NewEmail(props: NewEmailProps) {
	const { publisherName, title, readUrl, settingsUrl, unsubscribeUrl } = props;
	return (
		<Html lang="en">
			<Head />
			<Preview>{`“${title}” is waiting in your Unicorn Email inbox.`}</Preview>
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
						You have a new email from {publisherName}
					</Heading>
					<Text
						style={{ color: '#525252', fontSize: '14px', lineHeight: '24px', margin: '0 0 16px' }}
					>
						“{title}” is waiting in your Unicorn Email inbox.
					</Text>
					<Section style={{ margin: '8px 0 24px' }}>
						<Button
							href={readUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							Read it in your inbox
						</Button>
					</Section>
					<Text style={small}>Or paste this into your browser:</Text>
					<Text style={{ ...small, wordBreak: 'break-all' }}>{readUrl}</Text>
					<Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
					<Text style={small}>
						You get this because you follow {publisherName} and asked for an email when something
						arrives.{' '}
						<Link href={settingsUrl} style={{ color: '#737373', textDecoration: 'underline' }}>
							Change how often
						</Link>{' '}
						or{' '}
						<Link href={unsubscribeUrl} style={{ color: '#737373', textDecoration: 'underline' }}>
							turn these emails off
						</Link>
						. Neither unfollows anyone.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default NewEmail;
