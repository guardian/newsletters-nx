import { css } from '@emotion/react';
import { semanticSpacing } from '@guardian/stand';
import type { z, ZodType } from 'zod';
import type { NotedFields } from '../StandRedesignWizard';
// eslint-disable-next-line import/no-cycle -- schemaForm renders recursively for SchemaRecordArrayInput
import { SchemaField } from './SchemaField';
import type {
	FieldDef,
	FieldValue,
	NumberInputSettings,
	StringInputSettings,
} from './util';

export * from './util';

interface Props<T extends z.ZodRawShape> {
	schema: z.ZodObject<T>;
	data: Record<string, unknown>;
	changeValue: { (value: FieldValue, field: FieldDef): void };
	options?: Partial<Record<keyof T, string[]>>;
	/** Friendly text for a field's options, by field and then value. */
	optionLabels?: Partial<Record<keyof T, Record<string, string>>>;
	numberConfig?: Partial<Record<keyof T, NumberInputSettings>>;
	stringConfig?: Partial<Record<keyof T, StringInputSettings>>;
	showUnsupported?: boolean;
	excludedKeys?: string[];
	readOnlyKeys?: string[];
	validationWarnings: Record<string, string>;
	showErrors: boolean;
	touchedFields?: Set<string>;
	maxOptionsForRadioButtons?: number;
	explanations?: Partial<Record<keyof T, string>>;
	placeholders?: Partial<Record<keyof T, string>>;
	notedFields?: NotedFields;
	/** Tighter spacing for a form rendered inside another field, e.g. an array item. */
	nested?: boolean;
}

/**
 * Creates a form for the schema, Supports only primitives, optional primitives
 * and required string enums.
 */
export function StandRedesignSchemaForm<T extends z.ZodRawShape>({
	schema,
	data,
	changeValue,
	options = {},
	optionLabels = {},
	numberConfig = {},
	stringConfig = {},
	showUnsupported = false,
	excludedKeys = [],
	readOnlyKeys = [],
	notedFields = [],
	validationWarnings,
	showErrors,
	touchedFields,
	maxOptionsForRadioButtons = 0,
	explanations = {},
	placeholders = {},
	nested = false,
}: Props<T>) {
	const fields: FieldDef[] = [];
	for (const key in schema.shape) {
		const zod: ZodType | undefined = schema.shape[key] as ZodType | undefined;
		if (!zod) {
			continue;
		}

		if (excludedKeys.includes(key)) {
			continue;
		}

		fields.push({
			key,
			value: data[key],
			readOnly: readOnlyKeys.includes(key),
			zod,
		});
	}

	return fields.length > 0 ? (
		<div
			css={css`
				display: flex;
				flex-direction: column;
				gap: ${nested ? semanticSpacing.stackMd : semanticSpacing.stackLg};
				margin-top: ${nested ? 0 : semanticSpacing.stackXl};
			`}
		>
			{fields.map((field) => (
				<SchemaField
					isNoted={notedFields.includes(field.key)}
					key={field.key}
					options={options[field.key]}
					optionLabels={optionLabels[field.key]}
					numberInputSettings={numberConfig[field.key]}
					stringInputSettings={stringConfig[field.key]}
					change={changeValue}
					field={field}
					showUnsupported={showUnsupported}
					validationWarning={validationWarnings[field.key]}
					showErrors={showErrors || (touchedFields?.has(field.key) ?? false)}
					showAllErrors={showErrors}
					maxOptionsForRadioButtons={maxOptionsForRadioButtons}
					explanation={explanations[field.key]}
					placeholder={placeholders[field.key]}
				/>
			))}
		</div>
	) : null;
}
