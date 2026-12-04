import { getValidationWarnings } from '@newsletters-nx/newsletters-data-client';
import type { PrimitiveRecord } from '@newsletters-nx/newsletters-data-client';
import type { ZodObject, ZodRawShape } from 'zod';
// eslint-disable-next-line import/no-cycle -- schemaForm renders recursively for SchemaRecordArrayInput
import { StandRedesignSchemaForm } from '.';

interface Props {
	record: PrimitiveRecord;
	recordSchema: ZodObject<ZodRawShape>;
	editRecord: { (record: PrimitiveRecord, key: string): void };
	maxOptionsForRadioButtons?: number;
	/** Friendly text for a field's options, by field and then value. */
	optionLabels?: Record<string, Record<string, string>>;
	showErrors: boolean;
	touchedFields?: Set<string>;
	readOnly?: boolean;
	touchedFields?: Set<string>;
}

export const RecordInput = ({
	record,
	recordSchema,
	editRecord,
	maxOptionsForRadioButtons,
	optionLabels,
	showErrors,
	touchedFields,
	readOnly,
	touchedFields,
}: Props) => {
	const warnings = getValidationWarnings(record, recordSchema);
	return (
		<StandRedesignSchemaForm
			schema={recordSchema}
			data={record}
			validationWarnings={warnings}
			changeValue={(value, field) => {
				const mod: PrimitiveRecord = {};
				switch (typeof value) {
					case 'string':
					case 'number':
					case 'boolean':
					case 'undefined':
						mod[field.key] = value;
						break;
				}
				return editRecord({ ...record, ...mod }, field.key);
			}}
			showErrors={showErrors}
			touchedFields={touchedFields}
			maxOptionsForRadioButtons={maxOptionsForRadioButtons}
			optionLabels={optionLabels}
			readOnlyKeys={readOnly ? Object.keys(recordSchema.shape) : []}
			nested
		/>
	);
};
