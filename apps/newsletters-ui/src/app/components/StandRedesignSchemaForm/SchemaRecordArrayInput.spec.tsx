import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { SchemaRecordArrayInput } from './SchemaRecordArrayInput';

const recordSchema = z.object({
	subheading: z
		.string()
		.min(1, { error: 'Must not be empty' })
		.describe('read more subheading'),
	isDarkTheme: z.boolean().optional().describe('use dark theme for section'),
});

const records = [{ subheading: 'Recipes' }, { subheading: 'Reviews' }];

const renderRecordArrayInput = (value = records) => {
	const inputHandler = vi.fn();
	render(
		<SchemaRecordArrayInput
			label='"Read more" sections'
			value={value}
			inputHandler={inputHandler}
			recordSchema={recordSchema}
			showErrors={false}
		/>,
	);
	return inputHandler;
};

const subheadingInputs = () =>
	screen.getAllByRole<HTMLInputElement>('textbox', {
		name: /read more subheading/,
	});

describe('SchemaRecordArrayInput', () => {
	it('numbers each record and shows its fields', () => {
		renderRecordArrayInput();

		expect(screen.getByText('2 items')).toBeTruthy();
		expect(screen.getByText('Item 1')).toBeTruthy();
		expect(screen.getByText('Item 2')).toBeTruthy();
		expect(subheadingInputs().map((input) => input.value)).toEqual([
			'Recipes',
			'Reviews',
		]);
	});

	it('adds a record seeded from the schema', async () => {
		const inputHandler = renderRecordArrayInput();

		await userEvent.click(screen.getByRole('button', { name: 'Add new item' }));

		expect(inputHandler).toHaveBeenLastCalledWith([
			...records,
			{ subheading: '', isDarkTheme: false },
		]);
	});

	// The schema form's StringInput listens for `input`, not `change`.
	it('edits a field on one record', () => {
		const inputHandler = renderRecordArrayInput();

		fireEvent.input(subheadingInputs()[1]!, { target: { value: 'Puzzles' } });

		expect(inputHandler).toHaveBeenLastCalledWith([
			{ subheading: 'Recipes' },
			{ subheading: 'Puzzles' },
		]);
	});

	it('only shows a field error once that field has been edited', () => {
		renderRecordArrayInput([{ subheading: '' }]);
		expect(screen.queryByText('Must not be empty')).toBeNull();

		fireEvent.input(subheadingInputs()[0]!, { target: { value: '' } });

		expect(screen.getByText('Must not be empty')).toBeTruthy();
	});

	it('removes a record', async () => {
		const inputHandler = renderRecordArrayInput();

		await userEvent.click(
			screen.getByRole('button', { name: 'Remove item 1' }),
		);

		expect(inputHandler).toHaveBeenLastCalledWith([{ subheading: 'Reviews' }]);
	});
});
