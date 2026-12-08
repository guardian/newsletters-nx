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

		it('shows the bullet list style and breaking news in the body options', () => {
			renderFields(bodySettings);

			const bodyOptions = screen.getByRole('region', { name: 'Body options' });
			expect(
				within(bodyOptions).getByRole('button', {
					name: /Bullet list style$/,
				}),
			).toHaveTextContent('Lined');
			expect(
				within(
					screen.getByRole('group', { name: 'Breaking news' }),
				).getByLabelText('Include breaking news section'),
			).toBeChecked();
			expect(bodyOptions).toHaveTextContent(
				'Controls body section options of the newsletter',
			);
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

	describe('"Read more" and Automated Fronts sections', () => {
		const readMore = {
			subheading: 'More on food',
			wording: 'Read more food',
			onwardPath: '/food',
			isDarkTheme: true,
		};
		const front = {
			subheading: 'Top stories',
			insertPosition: 2,
			frontPath: '/uk',
			sectionName: 'UK',
			maxArticles: 3,
			partBuilderFunction: 'buildNumberedListPartWithKeyword' as const,
		};
		const sectionSettings: LayoutSettings = {
			...savedSettings,
			readMoreSections: [readMore],
			automatedFrontSections: [front],
		};
		const readMoreGroup = () =>
			screen.getByRole('group', { name: '"Read more" sections' });
		const frontsGroup = () =>
			screen.getByRole('group', { name: 'Automated Fronts sections' });
		const onwardPath = () =>
			within(readMoreGroup()).getByRole('textbox', { name: 'Onward path' });
		const pathError = 'Enter only the path, starting with a slash';

		it('shows the saved sections as numbered items', () => {
			renderFields(sectionSettings);

			expect(within(readMoreGroup()).getByText('Item 1')).toBeInTheDocument();
			expect(
				within(readMoreGroup()).getByRole('textbox', { name: 'Subheading' }),
			).toHaveValue('More on food');
			expect(onwardPath()).toHaveValue('/food');
			expect(
				within(readMoreGroup()).getByLabelText('Use dark theme for section'),
			).toBeChecked();
			expect(within(frontsGroup()).getByText('Item 1')).toBeInTheDocument();
			expect(
				within(frontsGroup()).getByRole('textbox', { name: 'Front path' }),
			).toHaveValue('/uk');
		});

		it('has no URL field for a "Read more" section', () => {
			renderFields(sectionSettings);

			expect(
				within(readMoreGroup()).queryByRole('textbox', { name: /url/i }),
			).toBeNull();
		});

		it('shows layout functions by their friendly labels', () => {
			renderFields(sectionSettings);

			expect(selectButton('Layout function')).toHaveTextContent(
				'Numbered list with keyword',
			);
		});

		it('changes the layout function', async () => {
			const onChange = renderFields(sectionSettings);
			await choose('Layout function', 'Numbered list');

			expect(onChange).toHaveBeenCalledWith('automatedFrontSections', [
				{ ...front, partBuilderFunction: 'buildNumberedListPart' },
			]);
		});

		it('adds a "Read more" section', async () => {
			const onChange = renderFields(sectionSettings);
			await userEvent.click(
				within(readMoreGroup()).getByRole('button', { name: 'Add new item' }),
			);

			expect(onChange).toHaveBeenCalledWith('readMoreSections', [
				readMore,
				expect.objectContaining({ subheading: '', onwardPath: '' }),
			]);
		});

		it('changes the onward path', () => {
			const onChange = renderFields(sectionSettings);
			fireEvent.input(onwardPath(), { target: { value: '/travel' } });

			expect(onChange).toHaveBeenCalledWith('readMoreSections', [
				{ ...readMore, onwardPath: '/travel' },
			]);
		});

		it('removes the setting when the last section is removed', async () => {
			const onChange = renderFields(sectionSettings);
			await userEvent.click(
				within(frontsGroup()).getByRole('button', { name: 'Remove item 1' }),
			);

			expect(onChange).toHaveBeenCalledWith(
				'automatedFrontSections',
				undefined,
			);
		});

		it('rejects a full URL as the onward path once it is edited', () => {
			renderFields({
				...sectionSettings,
				readMoreSections: [
					{ ...readMore, onwardPath: 'https://www.theguardian.com/food' },
				],
			});
			expect(screen.queryByText(pathError, { exact: false })).toBeNull();

			fireEvent.input(onwardPath(), {
				target: { value: 'https://www.theguardian.com/travel' },
			});

			expect(screen.getByText(pathError, { exact: false })).toBeInTheDocument();
		});

		it('shows section errors when asked to', () => {
			renderFields(
				{
					...sectionSettings,
					readMoreSections: [
						{ ...readMore, onwardPath: 'https://example.com' },
					],
				},
				{ errorDisplay: 'all' },
			);

			expect(screen.getByText(pathError, { exact: false })).toBeInTheDocument();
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
