import type { Metadata } from 'next';
import { PromotionPreview } from './promotion-preview';

export const metadata: Metadata = { title: 'Sample promotions · Email Mark designs' };

export default function PromotionsPage() {
	return <PromotionPreview />;
}
