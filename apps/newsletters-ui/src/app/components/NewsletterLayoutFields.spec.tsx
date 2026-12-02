import { fireEvent, render, screen } from '@testing-library/react';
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
const paletteOverride = () =>
	screen.getByRole('button', { name: /Palette override$/ });

const choosePaletteOverride = async (option: string) => {
	await userEvent.click(paletteOverride());
	await userEvent.click(await screen.findByRole('option', { name: option }));
};

describe('NewsletterLayoutFields', () => {
	it('shows the saved theme and hero options', () => {
		renderFields();

		expect(paletteOverride()).toHaveTextContent('Sport');
		expect(screen.getByLabelText('Show date')).toBeChecked();
		expect(screen.getByLabelText('Show standfirst')).not.toBeChecked();
		expect(screen.getByLabelText('Show image captions')).toBeChecked();
		expect(screen.getByLabelText('Dark headline background')).not.toBeChecked();
	});

	it('shows None when there is no palette override', () => {
		renderFields({ ...savedSettings, paletteOverride: undefined });

		expect(paletteOverride()).toHaveTextContent('None');
	});

	it('changes the palette override', async () => {
		const onChange = renderFields();
		await choosePaletteOverride('Culture');

		expect(onChange).toHaveBeenCalledWith('paletteOverride', 'culture');
	});

	it('clears the palette override when None is chosen', async () => {
		const onChange = renderFields();
		await choosePaletteOverride('None');

		expect(onChange).toHaveBeenCalledWith('paletteOverride', undefined);
	});

	it('changes a hero option', () => {
		const onChange = renderFields();
		fireEvent.click(screen.getByLabelText('Show standfirst'));

		expect(onChange).toHaveBeenCalledWith('displayStandfirst', true);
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
			{ errors: { contactEmail: emailError }, showAllErrors: true },
		);

		expect(screen.getByText(emailError)).toBeInTheDocument();
	});
});
