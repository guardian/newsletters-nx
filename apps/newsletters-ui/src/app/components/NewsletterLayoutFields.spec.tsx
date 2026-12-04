import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { LayoutSettings } from '../lib/newsletter-layout';
import { NewsletterLayoutFields } from './NewsletterLayoutFields';

const savedSettings: LayoutSettings = {
	displayDate: true,
	displayStandfirst: false,
	displayImageCaptions: true,
	darkHeadlineBackground: false,
	paletteOverride: 'sport',
};

const renderFields = (
	settings: LayoutSettings = savedSettings,
	props: Partial<ComponentProps<typeof NewsletterLayoutFields>> = {},
) => {
	const onChange = vi.fn();
	render(
		<NewsletterLayoutFields
			settings={settings}
			onChange={onChange}
			{...props}
		/>,
	);
	return onChange;
};

const footerEmail = () => screen.getByLabelText('Custom footer email');
const emailError = 'Enter a valid email address';

/** Stand selects render a button named "<selected option> <label>". */
const selectButton = (label: string) =>
	screen.getByRole('button', { name: new RegExp(`${label}$`) });

const choose = async (label: string, option: string) => {
	await userEvent.click(selectButton(label));
	await userEvent.click(await screen.findByRole('option', { name: option }));
};

const linkListItem = (n: number) =>
	screen.getByRole('textbox', { name: `Link list sections item ${n}` });
const subheadingError = 'Subheadings can’t be empty';

describe('NewsletterLayoutFields', () => {
	it('shows the saved theme and hero options', () => {
		renderFields();

		expect(selectButton('Palette override')).toHaveTextContent('Sport');
		expect(screen.getByLabelText('Show date')).toBeChecked();
		expect(screen.getByLabelText('Show standfirst')).not.toBeChecked();
		expect(screen.getByLabelText('Show image captions')).toBeChecked();
		expect(screen.getByLabelText('Dark headline background')).not.toBeChecked();
	});

	it('shows None when there is no palette override', () => {
		renderFields({ ...savedSettings, paletteOverride: undefined });

		expect(selectButton('Palette override')).toHaveTextContent('None');
	});

	it('changes the palette override', async () => {
		const onChange = renderFields();
		await choose('Palette override', 'Culture');

		expect(onChange).toHaveBeenCalledWith('paletteOverride', 'culture');
	});

	it('clears the palette override when None is chosen', async () => {
		const onChange = renderFields();
		await choose('Palette override', 'None');

		expect(onChange).toHaveBeenCalledWith('paletteOverride', undefined);
	});

	it('changes a hero option', () => {
		const onChange = renderFields();
		fireEvent.click(screen.getByLabelText('Show standfirst'));

		expect(onChange).toHaveBeenCalledWith('displayStandfirst', true);
	});

	describe('body options', () => {
		const bodySettings: LayoutSettings = {
			...savedSettings,
			bulletListStyle: 'lined',
			includeBreakingNews: true,
			linkListSubheading: ['Elsewhere', 'Further reading'],
			podcastSubheading: ['Listen'],
		};

		it('shows the saved body options', () => {
			renderFields(bodySettings);

			expect(selectButton('Bullet list style')).toHaveTextContent('Lined');
			expect(
				screen.getByLabelText('Include breaking news section'),
			).toBeChecked();
			expect(linkListItem(1)).toHaveValue('Elsewhere');
			expect(linkListItem(2)).toHaveValue('Further reading');
			expect(
				screen.getByRole('textbox', { name: 'Podcast sections item 1' }),
			).toHaveValue('Listen');
			expect(
				screen.getByRole('group', { name: 'Question block sections' }),
			).toHaveTextContent('No items');
			expect(
				screen.getByRole('group', { name: 'Dark subheading sections' }),
			).toHaveTextContent('No items');
		});

		it('shows the bullet list style and breaking news in their own panels', () => {
			renderFields(bodySettings);

			expect(
				within(
					screen.getByRole('group', { name: 'Breaking news' }),
				).getByLabelText('Include breaking news section'),
			).toBeChecked();
			expect(
				screen.getByRole('region', { name: 'Body options' }),
			).toHaveTextContent('Controls body section options of the newsletter');
			expect(linkListItem(1)).toHaveAttribute('placeholder', 'Section title');
		});

		it('shows None when there is no bullet list style', () => {
			renderFields();

			expect(selectButton('Bullet list style')).toHaveTextContent('None');
			expect(
				screen.getByLabelText('Include breaking news section'),
			).not.toBeChecked();
		});

		it('changes the bullet list style', async () => {
			const onChange = renderFields();
			await choose('Bullet list style', 'Bulleted');

			expect(onChange).toHaveBeenCalledWith('bulletListStyle', 'bulleted');
		});

		it('clears the bullet list style when None is chosen', async () => {
			const onChange = renderFields(bodySettings);
			await choose('Bullet list style', 'None');

			expect(onChange).toHaveBeenCalledWith('bulletListStyle', undefined);
		});

		it('turns the breaking news section on', () => {
			const onChange = renderFields();
			fireEvent.click(screen.getByLabelText('Include breaking news section'));

			expect(onChange).toHaveBeenCalledWith('includeBreakingNews', true);
		});

		it('adds a subheading', async () => {
			const onChange = renderFields(bodySettings);
			const linkLists = screen.getByRole('group', {
				name: 'Link list sections',
			});
			await userEvent.click(
				within(linkLists).getByRole('button', { name: 'Add new item' }),
			);

			expect(onChange).toHaveBeenCalledWith('linkListSubheading', [
				'Elsewhere',
				'Further reading',
				'',
			]);
		});

		it('removes a subheading', async () => {
			const onChange = renderFields(bodySettings);
			await userEvent.click(
				screen.getByRole('button', {
					name: 'Remove Link list sections item 1',
				}),
			);

			expect(onChange).toHaveBeenCalledWith('linkListSubheading', [
				'Further reading',
			]);
		});

		it('removes the setting when the last subheading is removed', async () => {
			const onChange = renderFields(bodySettings);
			await userEvent.click(
				screen.getByRole('button', { name: 'Remove Podcast sections item 1' }),
			);

			expect(onChange).toHaveBeenCalledWith('podcastSubheading', undefined);
		});

		it('shows a subheading error once the editor leaves a subheading', () => {
			renderFields(
				{ ...bodySettings, linkListSubheading: ['Elsewhere', ''] },
				{ errors: { linkListSubheading: subheadingError } },
			);
			expect(screen.queryByText(subheadingError)).toBeNull();

			fireEvent.blur(linkListItem(2));

			expect(screen.getByText(subheadingError)).toBeInTheDocument();
		});

		it('shows the subheading error when asked to', () => {
			renderFields(
				{ ...bodySettings, linkListSubheading: [''] },
				{
					errors: { linkListSubheading: subheadingError },
					errorDisplay: 'all',
				},
			);

			expect(screen.getByText(subheadingError)).toBeInTheDocument();
		});
	});

	it('shows the saved custom footer email', () => {
		renderFields({ ...savedSettings, contactEmail: 'news@theguardian.com' });

		expect(footerEmail()).toHaveValue('news@theguardian.com');
	});

	it('changes the custom footer email', () => {
		const onChange = renderFields();
		fireEvent.change(footerEmail(), {
			target: { value: ' editor@theguardian.com ' },
		});

		expect(onChange).toHaveBeenCalledWith(
			'contactEmail',
			'editor@theguardian.com',
		);
	});

	it('removes the custom footer email when the field is cleared', () => {
		const onChange = renderFields({
			...savedSettings,
			contactEmail: 'news@theguardian.com',
		});
		fireEvent.change(footerEmail(), { target: { value: '' } });

		expect(onChange).toHaveBeenCalledWith('contactEmail', undefined);
	});

	it('shows an email error once the editor leaves the field', () => {
		renderFields(
			{ ...savedSettings, contactEmail: 'not-an-email' },
			{ errors: { contactEmail: emailError } },
		);
		expect(screen.queryByText(emailError)).toBeNull();

		fireEvent.blur(footerEmail());

		expect(screen.getByText(emailError)).toBeInTheDocument();
		expect(footerEmail()).toHaveAttribute('aria-invalid', 'true');
	});

	it('shows every error when asked to', () => {
		renderFields(
			{ ...savedSettings, contactEmail: 'not-an-email' },
			{ errors: { contactEmail: emailError }, errorDisplay: 'all' },
		);

		expect(screen.getByText(emailError)).toBeInTheDocument();
	});
});
