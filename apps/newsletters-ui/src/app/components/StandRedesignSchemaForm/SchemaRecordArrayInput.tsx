import { Typography } from '@guardian/stand/Typography';
import { getEmptySchemaData } from '@newsletters-nx/newsletters-data-client';
import type { PrimitiveRecord } from '@newsletters-nx/newsletters-data-client';
import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { ZodObject, ZodRawShape } from 'zod';
import { isPrimitiveRecord } from '../../util';
import { ArrayFieldCard, ArrayFieldItem } from './ArrayFieldCard';
// eslint-disable-next-line import/no-cycle -- schemaForm renders recursively for SchemaRecordArrayInput
import { RecordInput } from './RecordInput';
import type { FieldProps, FieldValue } from './util';

export const SchemaRecordArrayInput: FunctionComponent<
	FieldProps & {
		value: PrimitiveRecord[];
		inputHandler: { (newValue: FieldValue): void };
		recordSchema: ZodObject<ZodRawShape>;
		maxOptionsForRadioButtons?: number;
		/** Friendly text for a field's options, by field and then value. */
		optionLabels?: Record<string, Record<string, string>>;
		showErrors: boolean;
		description?: string;
	}
> = (props) => {
	const {
		value,
		label,
		inputHandler,
		recordSchema,
		maxOptionsForRadioButtons,
		optionLabels,
		showErrors,
		description,
		readOnly,
	} = props;

	// Touched fields per record, so a field only shows its error once edited
	// (or once the whole form is showing errors).
	const [touched, setTouched] = useState<Array<Set<string>>>([]);

	const addNew = () => {
		const newRecord = getEmptySchemaData(recordSchema, {
			unwrapOptionals: true,
			setEnumsToFirstValue: true,
		});
		if (!isPrimitiveRecord(newRecord)) {
			console.warn(newRecord);
			return;
		}
		inputHandler([...value, newRecord]);
	};

	const deleteRecordIndex = (index: number) => {
		setTouched((prev) => [...prev.slice(0, index), ...prev.slice(index + 1)]);
		inputHandler([...value.slice(0, index), ...value.slice(index + 1)]);
	};

	const editRecordIndex = (
		index: number,
		updatedRecord: PrimitiveRecord,
		key: string,
	) => {
		setTouched((prev) => {
			const next = [...prev];
			next[index] = new Set(prev[index]).add(key);
			return next;
		});
		inputHandler([
			...value.slice(0, index),
			updatedRecord,
			...value.slice(index + 1),
		]);
	};

	return (
		<ArrayFieldCard
			label={label ?? ''}
			count={value.length}
			onAdd={addNew}
			description={description}
			// No `error` here: the array-level message repeats the first item field's
			// error, which RecordInput already shows beside that field.
			readOnly={readOnly}
		>
			{value.map((record, index) => (
				<ArrayFieldItem
					// Records have no stable id, and removing one shifts the rest up.
					key={index}
					removeLabel={`Remove item ${index + 1}`}
					onRemove={() => deleteRecordIndex(index)}
					readOnly={readOnly}
					header={
						<Typography variant="labelFormMd" element="span">
							Item {index + 1}
						</Typography>
					}
				>
					<RecordInput
						record={record}
						recordSchema={recordSchema}
						editRecord={(updatedRecord, key) => {
							editRecordIndex(index, updatedRecord, key);
						}}
						maxOptionsForRadioButtons={maxOptionsForRadioButtons}
						optionLabels={optionLabels}
						showErrors={showErrors}
						touchedFields={touched[index]}
						readOnly={readOnly}
					/>
				</ArrayFieldItem>
			))}
		</ArrayFieldCard>
	);
};
