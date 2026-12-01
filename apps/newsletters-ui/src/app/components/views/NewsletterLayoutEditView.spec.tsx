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
import { NewsletterLayoutEditView } from './NewsletterLayoutEditView';

vi.mock(
	'../../api-requests/save-newsletter-layout',
	async (importOriginal) => ({
		...(await importOriginal()),
		saveNewsletterLayout: vi.fn(),
	}),
);

// The real fields are added separately; one checkbox stands in for them.
vi.mock('../NewsletterLayoutFields', () => ({
	NewsletterLayoutFields: ({
		settings,
		onChange,
	}: {
		settings: { displayStandfirst: boolean };
		onChange: (key: 'displayStandfirst', value: boolean) => void;
	}) => (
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

const renderEditPage = ({
	canEdit = true,
	category = 'article-based',
}: { canEdit?: boolean; category?: NewsletterCategory } = {}) => {
	const newsletter = newsletterFixture({
		identityName: 'afternoon-update',
		category,
		renderingOptions,
	});
	const router = createMemoryRouter(
		[
			{
				path: '/newsletters/:id/layout/edit',
				loader: () => ({ newsletter, canEdit }),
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
	it('shows the options beside a preview, with nothing to save yet', async () => {
		renderEditPage();

		expect(
			await screen.findByRole('heading', { name: 'Edit newsletter layout' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('group', { name: 'Layout options' }),
		).toBeInTheDocument();
		expect(screen.getByText('Preview standfirst: false')).toBeInTheDocument();
		expect(saveButton()).toBeDisabled();
	});

	it('updates the preview as options change, before saving', async () => {
		renderEditPage();
		await changeAnOption();

		expect(
			await screen.findByText('Preview standfirst: true'),
		).toBeInTheDocument();
		expect(saveNewsletterLayout).not.toHaveBeenCalled();
	});

	it('returns to the Layout tab on Cancel when nothing has changed', async () => {
		renderEditPage();
		await screen.findByRole('heading', { name: 'Edit newsletter layout' });
		fireEvent.click(cancelButton());

		expect(
			await screen.findByRole('heading', { name: 'Layout tab' }),
		).toBeInTheDocument();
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

	it('sends editors without permission to the Layout tab', async () => {
		renderEditPage({ canEdit: false });

		expect(
			await screen.findByRole('heading', { name: 'Layout tab' }),
		).toBeInTheDocument();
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
		renderEditPage({ category: 'fronts-based' });

		expect(
			await screen.findByRole('heading', { name: 'Details tab' }),
		).toBeInTheDocument();
	});
});
