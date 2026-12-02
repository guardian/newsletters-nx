import { TextInput } from '@guardian/stand/TextInput';
import { ArrayFieldCard, ArrayFieldItem } from './ArrayFieldCard';

interface Props {
	data: string[];
	label: string;
	change: { (data: string[]): void };
	validationWarning?: string;
	description?: string;
	readOnly?: boolean;
}

export const ArrayInput = ({
	data,
	change,
	validationWarning,
	label,
	description,
	readOnly,
}: Props) => {
	const handleInput = (value: string, index: number) => {
		const dataCopy = [...data];
		dataCopy[index] = value;
		change(dataCopy);
	};

	const handleDelete = (index: number) => {
		const dataCopy = [...data];
		dataCopy.splice(index, 1);
		change(dataCopy);
	};

	const handleAdd = () => change([...data, '']);

	return (
		<ArrayFieldCard
			label={label}
			count={data.length}
			onAdd={handleAdd}
			description={description}
			error={validationWarning}
			readOnly={readOnly}
		>
			{data.map((item, index) => (
				<ArrayFieldItem
					// Items have no stable id, and removing one shifts the rest up.
					key={index}
					removeLabel={`Remove ${label} item ${index + 1}`}
					onRemove={() => handleDelete(index)}
					readOnly={readOnly}
					header={
						<TextInput
							aria-label={`${label} item ${index + 1}`}
							value={item}
							onChange={(value) => handleInput(value, index)}
							isDisabled={readOnly}
							theme={{ shared: { marginTop: '0' } }}
						/>
					}
				/>
			))}
		</ArrayFieldCard>
	);
};
