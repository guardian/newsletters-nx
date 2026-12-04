import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ArrayInput } from './ArrayInput';

const label = 'Link list subheading';

const renderArrayInput = (
	props: Partial<ComponentProps<typeof ArrayInput>>,
) => {
	const change = vi.fn();
	render(<ArrayInput data={[]} label={label} change={change} {...props} />);
	return change;
};

const itemInput = (n: number) =>
	screen.getByRole<HTMLInputElement>('textbox', { name: `${label} item ${n}` });

describe('ArrayInput', () => {
	it('shows "No items" when the list is empty', () => {
		renderArrayInput({});

		expect(screen.getByText('No items')).toBeTruthy();
		expect(screen.getByText('0 items')).toBeTruthy();
	});

	it('shows an input per item and the item count', () => {
		renderArrayInput({ data: ['Recipes', 'Reviews'] });

		expect(screen.getByText('2 items')).toBeTruthy();
		expect(itemInput(1).value).toBe('Recipes');
		expect(itemInput(2).value).toBe('Reviews');
	});

	it('adds, edits and removes items', async () => {
		const change = renderArrayInput({ data: ['Recipes', 'Reviews'] });

		await userEvent.click(screen.getByRole('button', { name: 'Add new item' }));
		expect(change).toHaveBeenLastCalledWith(['Recipes', 'Reviews', '']);

		fireEvent.change(itemInput(2), { target: { value: 'Puzzles' } });
		expect(change).toHaveBeenLastCalledWith(['Recipes', 'Puzzles']);

		await userEvent.click(
			screen.getByRole('button', { name: `Remove ${label} item 1` }),
		);
		expect(change).toHaveBeenLastCalledWith(['Reviews']);
	});

	it('shows the validation warning', () => {
		renderArrayInput({ validationWarning: 'Subheadings must not be empty' });

		expect(screen.getByText('Subheadings must not be empty')).toBeTruthy();
	});

	it('shows the explanation in a tooltip', async () => {
		renderArrayInput({ description: 'Shown above each link list' });

		await userEvent.hover(screen.getByRole('button', { name: 'Information' }));

		expect(await screen.findByText('Shown above each link list')).toBeTruthy();
	});

	it('hides the add and remove buttons when read-only', () => {
		renderArrayInput({ data: ['Recipes'], readOnly: true });

		expect(screen.queryByRole('button')).toBeNull();
	});

	it('shows the placeholder in empty items', () => {
		renderArrayInput({ data: [''], placeholder: 'Section title' });

		expect(itemInput(1).placeholder).toBe('Section title');
	});
});
