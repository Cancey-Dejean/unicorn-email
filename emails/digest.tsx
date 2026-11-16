// The notification digest (issue 71, design 23): what arrived in the subscriber's inbox from
// the publishers they chose, each a publisher, a promotion's name and when, linking into the
// inbox. Nothing of the promotions themselves. Rendered by `convex/notificationSender.ts` and
// sent through Resend from digest@unicornemail.com, with no open or click tracking.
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

export type DigestItem = { publisherName: string; title: string; when: string; url: string };

export type DigestProps = {
	frequency: 'daily' | 'weekly';
	items: DigestItem[];
	/** How many arrived, which can be more than are listed. */
	total: number;
	inboxUrl: string;
	settingsUrl: string;
	unsubscribeUrl: string;
};

export const digestSubjectFor = ({ items, total }: Pick<DigestProps, 'items' | 'total'>) =>
	total === 1
		? `New from ${items[0]!.publisherName} in your inbox`
		: `${total} new promotions from ${items[0]!.publisherName} and others`;

const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function Digest(props: DigestProps) {
	const { frequency, items, total, inboxUrl, settingsUrl, unsubscribeUrl } = props;
	const more = total - items.length;
	return (
		<Html lang="en">
			<Head />
			<Preview>{digestSubjectFor(props)}</Preview>
			<Body style={{ backgroundColor: '#f5f5f5', fontFamily: 'Helvetica, Arial, sans-serif' }}>
				<Container
					style={{
						backgroundColor: '#ffffff',
						borderRadius: '8px',
						margin: '32px auto',
						maxWidth: '520px',
						padding: '32px'
					}}
				>
					<Text
						style={{
							...small,
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
							fontWeight: 500
						}}
					>
						Your {frequency} digest
					</Text>
					<Heading as="h1" style={{ color: '#171717', fontSize: '20px', margin: '4px 0 20px' }}>
						{total === 1 ? '1 new promotion' : `${total} new promotions`} in your inbox
					</Heading>
					<Section style={{ borderTop: '1px solid #e5e5e5' }}>
						{items.map((item) => (
							<Section
								key={item.url}
								style={{ borderBottom: '1px solid #e5e5e5', padding: '12px 0' }}
							>
								<Text style={{ ...small, fontSize: '13px' }}>
									{item.publisherName} · {item.when}
								</Text>
								<Link
									href={item.url}
									style={{ color: '#171717', fontSize: '15px', fontWeight: 500 }}
								>
									{item.title}
								</Link>
							</Section>
						))}
					</Section>
					{more > 0 ? (
						<Text style={{ ...small, marginTop: '12px' }}>{`And ${more} more in your inbox.`}</Text>
					) : null}
					<Section style={{ margin: '24px 0' }}>
						<Button
							href={inboxUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							Open your inbox
						</Button>
					</Section>
					<Hr style={{ borderColor: '#e5e5e5', margin: '0 0 16px' }} />
					<Text style={small}>
						You get this because you turned on the digest for these publishers. It only lists what
						arrived; read them in Unicorn Email.{' '}
						<Link href={settingsUrl} style={{ color: '#737373', textDecoration: 'underline' }}>
							Change what’s in it
						</Link>{' '}
						or{' '}
						<Link href={unsubscribeUrl} style={{ color: '#737373', textDecoration: 'underline' }}>
							turn the digest off
						</Link>
						. Neither unfollows anyone.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default Digest;
