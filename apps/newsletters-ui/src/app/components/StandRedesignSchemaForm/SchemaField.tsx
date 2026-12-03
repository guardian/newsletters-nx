import { recursiveUnwrap } from '@newsletters-nx/newsletters-data-client';
import {
	z,
	ZodArray,
	ZodBoolean,
	ZodDate,
	ZodEmail,
	ZodEnum,
	ZodNumber,
	ZodObject,
	ZodOptional,
	ZodString,
	ZodURL,
} from 'zod';
import { frequencyOptions } from '../../lib/frequency-options';
import {
	isPrimitiveRecord,
	isPrimitiveRecordArray,
	isStringArray,
} from '../../util';
import { StandBooleanInput } from './BooleanInput';
import { StandDateInput } from './DateInput';
import { FieldWrapper } from './FieldWrapper';
import { StandNumberInput } from './NumberInput';
import { StandOptionalNumberInput } from './OptionalNumberInput';
import { StandRadioSelectInput } from './RadioSelectInput';
import { SchemaArrayInput } from './SchemaArrayInput';
// eslint-disable-next-line import/no-cycle -- schemaForm renders recursively for SchemaRecordArrayInput
import { SchemaRecordArrayInput } from './SchemaRecordArrayInput';
import { SchemaRecordInput } from './SchemaRecordInput';
import { StandSelectInput } from './SelectInput';
import { StandStringInput } from './StringInput';
import type {
	FieldDef,
	FieldValue,
	NumberInputSettings,
	StringInputSettings,
} from './util';
import { fieldValueAsDisplayString } from './util';

export type StandardFormProps = {
	label: string;
	inputHandler: (newValue: FieldValue) => void;
	placeholder?: string;
	readOnly?: boolean;
	optional?: boolean;
	error?: string;
	description?: string;
	isNoted?: boolean;
};

// T is the shape of the schema passed as a prop to the `SchemaForm`
// It is not currently used, but a better implementation or future feature may need it.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- could use the schema on a better implementations
interface SchemaFieldProps<T extends z.ZodRawShape> {
	field: FieldDef;
	change: { (value: FieldValue, field: FieldDef): void };
	options?: string[];
	/** Friendly text for this field's options, by value. */
	optionLabels?: Record<string, string>;
	showUnsupported?: boolean;
	numberInputSettings?: NumberInputSettings;
	stringInputSettings?: StringInputSettings;
	validationWarning?: string;
	showErrors: boolean;
	/** The form-level flag, ignoring whether this field has been touched. */
	showAllErrors?: boolean;
	maxOptionsForRadioButtons: number;
	explanation?: string;
	isNoted?: boolean;
	placeholder?: string;
}

const WrongValueTypeMessage = (props: { field: FieldDef }) => (
	<div>
		<p>Wrong value type for {props.field.key}</p>
		<p>value: {fieldValueAsDisplayString(props.field)} </p>
	</div>
);

const UnsupportedFieldMessage = (props: { field: FieldDef }) => (
	<div>
		<p>Unsupported Field: {props.field.key} </p>
		<p>value: {fieldValueAsDisplayString(props.field)} </p>
	</div>
);

const parseValueForZodDate = (
	value: unknown,
): { value: Date | undefined } | undefined => {
	if (typeof value === 'undefined' || value instanceof Date) {
		return { value };
	}
	if (typeof value === 'string') {
		const date = new Date(value);
		const coerceCheck = z.date().safeParse(date);
		if (coerceCheck.success) {
			return { value: date };
		}
	}
	return undefined;
};

export function SchemaField<T extends z.ZodRawShape>({
	field,
	change,
	options,
	optionLabels,
	showUnsupported = false,
	isNoted = false,
	numberInputSettings = {},
	stringInputSettings = {},
	validationWarning,
	showErrors,
	showAllErrors,
	maxOptionsForRadioButtons,
	explanation,
	placeholder,
}: SchemaFieldProps<T>) {
	const { key, value, zod, readOnly } = field;
	const inputHandler = (newValue: FieldValue) => {
		if (readOnly) {
			return;
		}
		if (zod instanceof ZodOptional && newValue === '') {
			return change(undefined, field);
		}
		change(newValue, field);
	};

	const standardProps: StandardFormProps = {
		label: zod.description ?? key,
		inputHandler,
		readOnly,
		optional: zod instanceof ZodOptional,
		error: showErrors ? validationWarning : undefined,
		description: explanation,
		isNoted,
	};

	const innerZod = recursiveUnwrap(zod);

	if (innerZod instanceof ZodDate) {
		const parsed = parseValueForZodDate(value);

		if (!parsed) {
			return <WrongValueTypeMessage field={field} />;
		}

		return (
			<StandDateInput
				{...standardProps}
				value={parsed.value}
				type={stringInputSettings.inputType}
			/>
		);
	}

	if (
		innerZod instanceof ZodString ||
		innerZod instanceof ZodURL ||
		innerZod instanceof ZodEmail
	) {
		if (typeof value !== 'string' && typeof value !== 'undefined') {
			return <WrongValueTypeMessage field={field} />;
		}

		// Custom handling for frequency field to use radio input with custom option
		if (key === 'frequency') {
			return (
				<StandRadioSelectInput
					isNoted={isNoted}
					{...standardProps}
					value={value}
					options={frequencyOptions}
					otherInputLabel="Custom (please specify)"
				/>
			);
		}

		if (options) {
			if (options.length <= maxOptionsForRadioButtons) {
				return (
					<StandRadioSelectInput
						isNoted={isNoted}
						{...standardProps}
						value={value}
						options={options}
					/>
				);
			}
			return (
				<StandSelectInput
					placeholder={placeholder}
					{...standardProps}
					value={value}
					isNoted={isNoted}
					options={options}
					optionLabels={optionLabels}
				/>
			);
		}

		return (
			<StandStringInput
				isNoted={isNoted}
				placeholder={placeholder}
				{...standardProps}
				value={value ?? ''}
				inputType={stringInputSettings.inputType}
			/>
		);
	}

	if (innerZod instanceof ZodBoolean) {
		if (typeof value !== 'boolean' && typeof value !== 'undefined') {
			return <WrongValueTypeMessage field={field} />;
		}
		return (
			<StandBooleanInput
				isNoted={isNoted}
				{...standardProps}
				value={value ?? false}
			/>
		);
	}

	if (innerZod instanceof ZodNumber) {
		if (typeof value !== 'number' && typeof value !== 'undefined') {
			return <WrongValueTypeMessage field={field} />;
		}

		if (zod instanceof ZodOptional) {
			return (
				<StandOptionalNumberInput
					{...standardProps}
					{...numberInputSettings}
					value={value}
					isNoted={isNoted}
				/>
			);
		}

		return (
			<StandNumberInput
				{...standardProps}
				{...numberInputSettings}
				value={value ?? 0}
				isNoted={isNoted}
			/>
		);
	}

	if (innerZod instanceof ZodEnum) {
		if (typeof value !== 'string' && typeof value !== 'undefined') {
			return <WrongValueTypeMessage field={field} />;
		}

		const options = isStringArray(innerZod.options)
			? innerZod.options
			: undefined;

		if (options && options.length <= maxOptionsForRadioButtons) {
			return (
				<StandRadioSelectInput
					{...standardProps}
					value={value}
					options={options}
					isNoted={isNoted}
				/>
			);
		}

		return (
			<StandSelectInput
				{...standardProps}
				placeholder={placeholder}
				value={value}
				options={options ?? []}
				optionLabels={optionLabels}
				isNoted={isNoted}
			/>
		);
	}

	if (innerZod instanceof ZodObject) {
		if (!isPrimitiveRecord(value) && typeof value !== 'undefined') {
			return <WrongValueTypeMessage field={field} />;
		}
		return (
			<FieldWrapper explanation={explanation}>
				<SchemaRecordInput
					{...standardProps}
					recordSchema={innerZod}
					value={value}
					showErrors={showErrors}
				/>
			</FieldWrapper>
		);
	}

	if (innerZod instanceof ZodArray) {
		if (
			innerZod.element instanceof ZodString ||
			innerZod.element instanceof ZodURL ||
			innerZod.element instanceof ZodEmail
		) {
			if (!isStringArray(value) && typeof value !== 'undefined') {
				return <WrongValueTypeMessage field={field} />;
			}
			return (
				<FieldWrapper>
					<SchemaArrayInput {...standardProps} value={value ?? []} />
				</FieldWrapper>
			);
		}

		if (innerZod.element instanceof ZodObject) {
			if (!isPrimitiveRecordArray(value) && typeof value !== 'undefined') {
				return <WrongValueTypeMessage field={field} />;
			}
			return (
				<FieldWrapper>
					<SchemaRecordArrayInput
						{...standardProps}
						value={value ?? []}
						recordSchema={innerZod.element}
						maxOptionsForRadioButtons={maxOptionsForRadioButtons}
						// Records track their own touched fields, so adding an item
						// doesn't flag the new, empty one straight away.
						showErrors={showAllErrors ?? showErrors}
					/>
				</FieldWrapper>
			);
		}
	}

	if (showUnsupported) {
		return <UnsupportedFieldMessage field={field} />;
	}

	return null;
}
