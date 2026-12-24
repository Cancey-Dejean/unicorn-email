// "The next issue is ready to edit" (issue 79, design 35): which series, when it's due, and that
// it goes out only once approved. Rendered by `convex/seriesEmails.ts` and sent through Resend.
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

export type SeriesDraftProps = {
	publisherName: string;
	seriesName: string;
	/** "Thursday, October 15 at 9:00 AM EDT" */
	when: string;
	editUrl: string;
};

export const seriesDraftSubject = ({ seriesName }: SeriesDraftProps) =>
	`The next ${seriesName} is ready to edit`;

const text = { color: '#525252', fontSize: '14px', lineHeight: '24px', margin: '0 0 16px' };
const small = { color: '#737373', fontSize: '12px', lineHeight: '20px', margin: '0' };

export function SeriesDraft(props: SeriesDraftProps) {
	const { publisherName, seriesName, when, editUrl } = props;
	return (
		<Html lang="en">
			<Head />
			<Preview>{`Due ${when}. It goes out only if you approve it.`}</Preview>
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
						The next {seriesName} is ready to edit
					</Heading>
					<Text style={text}>
						It’s due {when}. It goes out only if you approve it; if nobody does, nothing is sent and
						the draft waits for the next date.
					</Text>
					<Section style={{ margin: '8px 0 24px' }}>
						<Button
							href={editUrl}
							style={{
								backgroundColor: '#171717',
								borderRadius: '6px',
								color: '#ffffff',
								fontSize: '14px',
								fontWeight: 500,
								padding: '10px 20px'
							}}
						>
							Edit and approve
						</Button>
					</Section>
					<Text style={small}>Or paste this into your browser:</Text>
					<Text style={{ ...small, wordBreak: 'break-all' }}>{editUrl}</Text>
					<Hr style={{ borderColor: '#e5e5e5', margin: '24px 0' }} />
					<Text style={small}>
						You get this because you look after this series for {publisherName}. To stop, pause or
						remove the series in the studio.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export default SeriesDraft;
