import type { NewsletterCategory } from '@newsletters-nx/newsletters-data-client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newsletterFixture } from '../../../test-utils/newsletter';
import {
	saveLayoutErrorMessage,
	saveNewsletterLayout,
} from '../../api-requests/save-newsletter-layout';
import { isFeatureSwitchEnabled } from '../../featureSwitches';
import type { NewsletterLayoutFieldsProps } from '../NewsletterLayoutFields';
import { NewsletterLayoutEditView } from './NewsletterLayoutEditView';

vi.mock(
	'../../api-requests/save-newsletter-layout',
	async (importOriginal) => ({
		...(await importOriginal()),
		saveNewsletterLayout: vi.fn(),
	}),
);

// Replace this stand-in with a real control when the first layout field is added.
vi.mock('../NewsletterLayoutFields', () => ({
	NewsletterLayoutFields: ({
		settings,
		onChange,
	}: NewsletterLayoutFieldsProps) => (
		<label>
			<input
				type="checkbox"
				checked={settings.displayStandfirst}
				onChange={(event) =>
					onChange('displayStandfirst', event.currentTarget.checked)
				}
			/>
			Display standfirst
		</label>
	),
}));

vi.mock('../NewsletterLayoutPreview', () => ({
	NewsletterLayoutPreview: ({
		newsletter,
	}: {
		newsletter: { renderingOptions?: { displayStandfirst: boolean } };
	}) => (
		<p>
			Preview standfirst:{' '}
			{String(newsletter.renderingOptions?.displayStandfirst)}
		</p>
	),
}));

vi.mock('../../featureSwitches', () => ({ isFeatureSwitchEnabled: vi.fn() }));

beforeEach(() => {
	vi.mocked(isFeatureSwitchEnabled).mockReturnValue(true);
});

afterEach(() => {
	vi.resetAllMocks();
});

const renderingOptions = {
	displayDate: true,
	displayStandfirst: false,
	displayImageCaptions: false,
};

const renderEditPage = (category: NewsletterCategory = 'article-based') => {
	const newsletter = newsletterFixture({
		identityName: 'afternoon-update',
		category,
		renderingOptions,
	});
	const router = createMemoryRouter(
		[
			{
				path: '/newsletters/:id/layout/edit',
				loader: () => ({ newsletter, canEdit: true }),
				element: <NewsletterLayoutEditView />,
			},
			{ path: '/newsletters/:id/layout', element: <h1>Layout tab</h1> },
			{ path: '/newsletters/:id/details', element: <h1>Details tab</h1> },
		],
		{ initialEntries: ['/newsletters/afternoon-update/layout/edit'] },
	);
	render(<RouterProvider router={router} />);
	return newsletter;
};

const changeAnOption = async () => {
	fireEvent.click(await screen.findByLabelText('Display standfirst'));
};
const saveButton = () => screen.getByRole('button', { name: 'Save layout' });
const cancelButton = () => screen.getByRole('button', { name: 'Cancel' });

describe('NewsletterLayoutEditView', () => {
	it('updates the preview as options change, before saving', async () => {
		renderEditPage();
		await changeAnOption();

		expect(
			await screen.findByText('Preview standfirst: true'),
		).toBeInTheDocument();
		expect(saveNewsletterLayout).not.toHaveBeenCalled();
	});

	it('saves the changes and returns to the Layout tab', async () => {
		const newsletter = renderEditPage();
		vi.mocked(saveNewsletterLayout).mockResolvedValue({
			ok: true,
			newsletter,
		});
		await changeAnOption();
		fireEvent.click(saveButton());

		expect(
			await screen.findByRole('heading', { name: 'Layout tab' }),
		).toBeInTheDocument();
		expect(screen.queryByText('Discard unsaved changes?')).toBeNull();
		expect(saveNewsletterLayout).toHaveBeenCalledWith(
			newsletter,
			renderingOptions,
			{ ...renderingOptions, displayStandfirst: true },
		);
	});

	it('keeps the changes and explains when saving fails', async () => {
		renderEditPage();
		vi.mocked(saveNewsletterLayout).mockResolvedValue({
			ok: false,
			message: saveLayoutErrorMessage,
		});
		await changeAnOption();
		fireEvent.click(saveButton());

		expect(await screen.findByRole('alert')).toHaveTextContent(
			saveLayoutErrorMessage,
		);
		expect(screen.getByLabelText('Display standfirst')).toBeChecked();
		expect(saveButton()).toBeEnabled();
	});

	it('warns before leaving with unsaved changes', async () => {
		renderEditPage();
		await changeAnOption();
		fireEvent.click(cancelButton());

		await screen.findByText('Discard unsaved changes?');
		fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
		await waitFor(() =>
			expect(screen.queryByText('Discard unsaved changes?')).toBeNull(),
		);
		expect(screen.getByLabelText('Display standfirst')).toBeChecked();

		fireEvent.click(cancelButton());
		fireEvent.click(
			await screen.findByRole('button', { name: 'Discard changes' }),
		);
		expect(
			await screen.findByRole('heading', { name: 'Layout tab' }),
		).toBeInTheDocument();
		expect(saveNewsletterLayout).not.toHaveBeenCalled();
	});

	it('sends editors to the Layout tab while the page is switched off', async () => {
		vi.mocked(isFeatureSwitchEnabled).mockReturnValue(false);
		renderEditPage();

		expect(
			await screen.findByRole('heading', { name: 'Layout tab' }),
		).toBeInTheDocument();
		expect(isFeatureSwitchEnabled).toHaveBeenCalledWith('switch-layout-editor');
	});

	it('sends other newsletter categories to the Details tab', async () => {
		renderEditPage('fronts-based');

		expect(
			await screen.findByRole('heading', { name: 'Details tab' }),
		).toBeInTheDocument();
	});
});
