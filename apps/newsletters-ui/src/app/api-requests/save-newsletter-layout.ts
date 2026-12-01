import type { NewsletterData } from '@newsletters-nx/newsletters-data-client';
import type { LayoutSettings } from '../lib/newsletter-layout';
import { mergeLayoutSettings } from '../lib/newsletter-layout';
import { fetchApiData } from './fetch-api-data';
import { requestNewsletterEdit } from './request-newsletter-edit';

export const saveLayoutErrorMessage =
	'Could not save the layout. Your changes have not been saved.';

export type SaveLayoutResult =
	| { ok: true; newsletter: NewsletterData }
	| { ok: false; message: string };

/**
 * Saves only the layout settings changed on the page. Saving replaces the
 * whole rendering options object, so the latest saved options are re-read
 * first; banners and anything changed elsewhere since the page opened are kept.
 */
export const saveNewsletterLayout = async (
	newsletter: Pick<NewsletterData, 'identityName' | 'listId'>,
	initial: LayoutSettings,
	edited: LayoutSettings,
): Promise<SaveLayoutResult> => {
	try {
		const latest = await fetchApiData<NewsletterData>(
			`/api/newsletters/${encodeURIComponent(newsletter.identityName)}`,
		);
		if (latest?.listId !== newsletter.listId) {
			return { ok: false, message: saveLayoutErrorMessage };
		}
		const response = await requestNewsletterEdit(latest.listId, {
			renderingOptions: mergeLayoutSettings(
				latest.renderingOptions,
				initial,
				edited,
			),
		});
		return response.ok
			? { ok: true, newsletter: response.data }
			: { ok: false, message: saveLayoutErrorMessage };
	} catch {
		return { ok: false, message: saveLayoutErrorMessage };
	}
};
