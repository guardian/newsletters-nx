import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ArrayInput } from './ArrayInput';

const label = 'Link list subheading';

const renderArrayInput = (
	props: Partial<Parameters<typeof ArrayInput>[0]> = {},
) => {
	const change = vi.fn();
	render(<ArrayInput data={[]} label={label} change={change} {...props} />);
	return { change, group: screen.getByRole('group', { name: label }) };
};

describe('ArrayInput', () => {
	it('shows the empty state and a zero count when there are no items', () => {
		const { group } = renderArrayInput();

		expect(within(group).getByText('No items')).toBeTruthy();
		expect(within(group).getByText('0 items')).toBeTruthy();
		expect(within(group).queryByRole('textbox')).toBeNull();
	});

	it('shows an input per item and the item count', () => {
		const { group } = renderArrayInput({ data: ['Recipes', 'Reviews'] });

		expect(within(group).getByText('2 items')).toBeTruthy();
		expect(
			within(group).getByRole<HTMLInputElement>('textbox', {
				name: `${label} item 1`,
			}).value,
		).toBe('Recipes');
		expect(
			within(group).getByRole<HTMLInputElement>('textbox', {
				name: `${label} item 2`,
			}).value,
		).toBe('Reviews');
	});

	it('adds an empty item', async () => {
		const { group, change } = renderArrayInput({ data: ['Recipes'] });

		await userEvent.click(
			within(group).getByRole('button', { name: 'Add new item' }),
		);

		expect(change).toHaveBeenLastCalledWith(['Recipes', '']);
	});

	it('edits an item', async () => {
		const { group, change } = renderArrayInput({ data: ['Recipes', ''] });

		await userEvent.type(
			within(group).getByRole('textbox', { name: `${label} item 2` }),
			'R',
		);

		expect(change).toHaveBeenLastCalledWith(['Recipes', 'R']);
	});

	it('removes an item', async () => {
		const { group, change } = renderArrayInput({
			data: ['Recipes', 'Reviews', 'Puzzles'],
		});

		await userEvent.click(
			within(group).getByRole('button', { name: `Remove ${label} item 2` }),
		);

		expect(change).toHaveBeenLastCalledWith(['Recipes', 'Puzzles']);
	});

	it('shows the validation warning', () => {
		const { group } = renderArrayInput({
			validationWarning: 'Subheadings must not be empty',
		});

		expect(
			within(group).getByText('Subheadings must not be empty'),
		).toBeTruthy();
	});

	it('hides the add and remove buttons when read-only', () => {
		const { group } = renderArrayInput({ data: ['Recipes'], readOnly: true });

		expect(within(group).queryByRole('button')).toBeNull();
	});
});
