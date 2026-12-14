import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newsletterFixture } from '../../../test-utils/newsletter';
import { fetchPostApiData } from '../../api-requests/fetch-api-data';
import { NewsletterLayoutView } from './NewsletterLayoutView';

vi.mock('../../api-requests/fetch-api-data', () => ({
	fetchPostApiData: vi.fn(),
}));
vi.mock('../../hooks/user-hooks', () => ({
	usePermissions: () => ({ editEverything: false, useJsonEditor: false }),
}));
// The shared fixture is not a complete newsletter, so skip schema validation.
vi.mock('@newsletters-nx/newsletters-data-client', async (importOriginal) => ({
	...(await importOriginal<object>()),
	isNewsletterData: () => true,
}));

afterEach(() => {
	vi.resetAllMocks();
});

const renderLayoutPage = () => {
	const newsletter = newsletterFixture({
		identityName: 'afternoon-update',
		category: 'article-based',
	});
	const router = createMemoryRouter(
		[
			{
				path: '/newsletters/:id/layout',
				loader: () => newsletter,
				element: <NewsletterLayoutView />,
			},
		],
		{ initialEntries: ['/newsletters/afternoon-update/layout'] },
	);
	render(<RouterProvider router={router} />);
};

describe('NewsletterLayoutView preview', () => {
	it('shows an error if the preview could not be loaded', async () => {
		// fetchPostApiData resolves undefined when the API responds with an error
		vi.mocked(fetchPostApiData).mockResolvedValue(undefined);

		renderLayoutPage();

		expect(
			await screen.findByText('Could not load the email preview.'),
		).toBeTruthy();
		expect(fetchPostApiData).toHaveBeenCalledWith(
			'/api/rendering-templates/preview',
			expect.objectContaining({ identityName: 'afternoon-update' }),
		);
	});

	it('shows no error if the preview loads', async () => {
		vi.mocked(fetchPostApiData).mockResolvedValue({ html: '<p>Email</p>' });

		renderLayoutPage();

		await waitFor(() => expect(fetchPostApiData).toHaveBeenCalled());
		expect(screen.queryByText('Could not load the email preview.')).toBeNull();
	});
});
