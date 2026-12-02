import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { SchemaRecordArrayInput } from './SchemaRecordArrayInput';

const label = '"Read more" sections';

const recordSchema = z.object({
	subheading: z.string().describe('read more subheading'),
	isDarkTheme: z.boolean().optional().describe('use dark theme for section'),
});

const renderRecordArrayInput = (
	value: Array<Record<string, string | boolean | undefined>> = [],
) => {
	const inputHandler = vi.fn();
	render(
		<SchemaRecordArrayInput
			label={label}
			value={value}
			inputHandler={inputHandler}
			recordSchema={recordSchema}
			showErrors={false}
		/>,
	);
	return { inputHandler, group: screen.getByRole('group', { name: label }) };
};

describe('SchemaRecordArrayInput', () => {
	it('shows the empty state when there are no records', () => {
		const { group } = renderRecordArrayInput();

		expect(within(group).getByText('No items')).toBeTruthy();
		expect(within(group).getByText('0 items')).toBeTruthy();
	});

	it('numbers each record and shows its fields', () => {
		const { group } = renderRecordArrayInput([
			{ subheading: 'Recipes' },
			{ subheading: 'Reviews' },
		]);

		expect(within(group).getByText('2 items')).toBeTruthy();
		expect(within(group).getByRole('heading', { name: 'Item 1' })).toBeTruthy();
		expect(within(group).getByRole('heading', { name: 'Item 2' })).toBeTruthy();
		expect(
			within(group)
				.getAllByRole<HTMLInputElement>('textbox', {
					name: /read more subheading/,
				})
				.map((input) => input.value),
		).toEqual(['Recipes', 'Reviews']);
	});

	it('adds a record seeded from the schema', async () => {
		const { group, inputHandler } = renderRecordArrayInput([
			{ subheading: 'Recipes' },
		]);

		await userEvent.click(
			within(group).getByRole('button', { name: 'Add new item' }),
		);

		expect(inputHandler).toHaveBeenLastCalledWith([
			{ subheading: 'Recipes' },
			{ subheading: '', isDarkTheme: false },
		]);
	});

	it('edits a field on one record', async () => {
		const { group, inputHandler } = renderRecordArrayInput([
			{ subheading: 'Recipes' },
			{ subheading: '' },
		]);

		const [, secondSubheading] = within(group).getAllByRole('textbox', {
			name: /read more subheading/,
		});
		if (!secondSubheading) {
			throw new Error('second subheading not rendered');
		}
		await userEvent.type(secondSubheading, 'R');

		expect(inputHandler).toHaveBeenLastCalledWith([
			{ subheading: 'Recipes' },
			{ subheading: 'R' },
		]);
	});

	it('removes a record', async () => {
		const { group, inputHandler } = renderRecordArrayInput([
			{ subheading: 'Recipes' },
			{ subheading: 'Reviews' },
		]);

		await userEvent.click(
			within(group).getByRole('button', { name: 'Remove item 1' }),
		);

		expect(inputHandler).toHaveBeenLastCalledWith([{ subheading: 'Reviews' }]);
	});
});
