import type { Metadata } from 'next';
import { PromotionPreview } from './promotion-preview';

export const metadata: Metadata = { title: 'Sample promotions · Unicorn Email designs' };

export default function PromotionsPage() {
	return <PromotionPreview />;
}
