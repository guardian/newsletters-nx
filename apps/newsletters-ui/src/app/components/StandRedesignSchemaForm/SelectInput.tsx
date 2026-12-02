import { Option, Select } from '@guardian/stand/Select';
import type { FunctionComponent } from 'react';
import type { Key } from 'react-aria-components';
import { NotedLabel } from './NotedLabel';
import type { StandardFormProps } from './SchemaField';
import type { FieldProps } from './util';

const EMPTY_STRING = '';

export const StandSelectInput: FunctionComponent<
	FieldProps &
		StandardFormProps & {
			value: string | undefined;
			options: string[];
			/** Friendly text for options, by value. Others show their value. */
			optionLabels?: Record<string, string>;
		}
> = (props) => {
	const {
		value,
		description,
		optional,
		options,
		optionLabels,
		inputHandler,
		label = 'value',
	} = props;
	const handleChange = (value: Key | Key[] | null) => {
		console.log(value);
		if (value === EMPTY_STRING || value === null) {
			return inputHandler(undefined);
		}
		return inputHandler(value as string);
	};
	const valueAsString = value ?? EMPTY_STRING;

	return (
		<Select
			label={label}
			description={description}
			value={valueAsString}
			onChange={handleChange}
			renderLabel={props.isNoted ? NotedLabel : undefined}
			placeholder={props.placeholder}
			error={props.error}
			isInvalid={!!props.error}
		>
			{optional && <Option value={{ EMPTY_STRING }}>[none]</Option>}
			{options.map((option) => (
				// The id keeps the value selectable when the text is a friendly label.
				<Option key={option} id={option}>
					{optionLabels?.[option] ?? option}
				</Option>
			))}
		</Select>
	);
};
