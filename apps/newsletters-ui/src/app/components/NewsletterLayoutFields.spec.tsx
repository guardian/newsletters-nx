import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const renderFields = (settings: LayoutSettings = savedSettings) => {
	const onChange = vi.fn();
	render(<NewsletterLayoutFields settings={settings} onChange={onChange} />);
	return onChange;
};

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

	it.each([
		['Show date', 'displayDate', false],
		['Show standfirst', 'displayStandfirst', true],
		['Show image captions', 'displayImageCaptions', false],
		['Dark headline background', 'darkHeadlineBackground', true],
	])('turns "%s" on and off', (label, key, value) => {
		const onChange = renderFields();
		fireEvent.click(screen.getByLabelText(label));

		expect(onChange).toHaveBeenCalledWith(key, value);
	});
});
