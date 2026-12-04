import type { FunctionComponent } from 'react';
import { ArrayInput } from './ArrayInput';
import type { FieldProps, FieldValue } from './util';

export const SchemaArrayInput: FunctionComponent<
	FieldProps & {
		value: string[];
		inputHandler: { (newValue: FieldValue): void };
		description?: string;
	}
> = (props) => {
	const { value, label, inputHandler, description, readOnly } = props;
	const sendValue = (data: string[]) => {
		inputHandler(data);
	};

	return (
		<ArrayInput
			data={value}
			label={label ?? ''}
			change={sendValue}
			validationWarning={props.error}
			description={description}
			readOnly={readOnly}
		/>
	);
};
