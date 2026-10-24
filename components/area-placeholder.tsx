import { SiteHeader } from '@/components/site-header';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';

/** Stands in for an area's first screen until its phase wires it to Convex. */
export function AreaPlaceholder({
	title,
	icon,
	heading,
	description
}: {
	title: string;
	icon: React.ReactNode;
	heading: string;
	description: string;
}) {
	return (
		<>
			<SiteHeader title={title} />
			<Empty className="flex-1">
				<EmptyHeader>
					<EmptyMedia variant="icon">{icon}</EmptyMedia>
					<EmptyTitle>{heading}</EmptyTitle>
					<EmptyDescription>{description}</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</>
	);
}
