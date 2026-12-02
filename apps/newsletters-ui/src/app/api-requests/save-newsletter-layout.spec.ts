import type {
	NewsletterData,
	RenderingOptions,
} from '@newsletters-nx/newsletters-data-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialLayoutSettings } from '../lib/newsletter-layout';
import { fetchApiData } from './fetch-api-data';
import { requestNewsletterEdit } from './request-newsletter-edit';
import {
	saveLayoutErrorMessage,
	saveNewsletterLayout,
} from './save-newsletter-layout';

vi.mock('./fetch-api-data', () => ({ fetchApiData: vi.fn() }));
vi.mock('./request-newsletter-edit', () => ({
	requestNewsletterEdit: vi.fn(),
}));

afterEach(() => {
	vi.resetAllMocks();
});

const opened: RenderingOptions = {
	displayDate: true,
	displayStandfirst: false,
	displayImageCaptions: false,
};
const newsletter = { identityName: 'news/uk', listId: 42 };
const initial = initialLayoutSettings(opened);
const edited = { ...initial, displayStandfirst: true };

const latestNewsletter = (renderingOptions: RenderingOptions) =>
	({ ...newsletter, renderingOptions }) as NewsletterData;

describe('saveNewsletterLayout', () => {
	it('applies the changes to the latest saved options', async () => {
		const latest = {
			...opened,
			mainBannerUrl: 'https://example.com/banner.png',
		};
		vi.mocked(fetchApiData).mockResolvedValue(latestNewsletter(latest));
		const updated = latestNewsletter({ ...latest, displayStandfirst: true });
		vi.mocked(requestNewsletterEdit).mockResolvedValue({
			ok: true,
			total: 1,
			data: updated,
		});

		await expect(
			saveNewsletterLayout(newsletter, initial, edited),
		).resolves.toEqual({ ok: true, newsletter: updated });
		expect(fetchApiData).toHaveBeenCalledWith('/api/newsletters/news%2Fuk');
		expect(requestNewsletterEdit).toHaveBeenCalledWith(42, {
			renderingOptions: { ...latest, displayStandfirst: true },
		});
	});

	it('does not save when the newsletter cannot be reloaded', async () => {
		vi.mocked(fetchApiData).mockResolvedValue(undefined);

		await expect(
			saveNewsletterLayout(newsletter, initial, edited),
		).resolves.toEqual({ ok: false, message: saveLayoutErrorMessage });
		expect(requestNewsletterEdit).not.toHaveBeenCalled();
	});

	it('reports a rejected save', async () => {
		vi.mocked(fetchApiData).mockResolvedValue(latestNewsletter(opened));
		vi.mocked(requestNewsletterEdit).mockResolvedValue({
			ok: false,
			message: 'Not a valid partial newsletter',
		});

		await expect(
			saveNewsletterLayout(newsletter, initial, edited),
		).resolves.toEqual({ ok: false, message: saveLayoutErrorMessage });
	});

	it('reports a failed request', async () => {
		vi.mocked(fetchApiData).mockResolvedValue(latestNewsletter(opened));
		vi.mocked(requestNewsletterEdit).mockRejectedValue(new Error('offline'));

		await expect(
			saveNewsletterLayout(newsletter, initial, edited),
		).resolves.toEqual({ ok: false, message: saveLayoutErrorMessage });
	});
});
