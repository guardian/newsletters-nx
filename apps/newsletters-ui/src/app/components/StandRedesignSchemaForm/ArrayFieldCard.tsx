import { css } from '@emotion/react';
import {
	baseSpacing,
	semanticColors,
	semanticRadius,
	semanticSpacing,
} from '@guardian/stand';
import { Badge } from '@guardian/stand/Badge';
import { Button } from '@guardian/stand/Button';
import { IconButton } from '@guardian/stand/IconButton';
import { InlineMessage } from '@guardian/stand/InlineMessage';
import { Typography } from '@guardian/stand/Typography';
import type { ReactNode } from 'react';
import { useId } from 'react';

const cardStyles = css`
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semanticSpacing.stackMd};
	padding: ${baseSpacing['16Px']};
	background: ${semanticColors.bg.raisedLevel1};
	border: 1px solid ${semanticColors.border.weak};
	border-radius: ${semanticRadius.cornerSm};
`;

const headerStyles = css`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: ${baseSpacing['8Px']};
	width: 100%;
`;

const countBadgeStyles = css`
	flex-shrink: 0;
	background: ${semanticColors.fill.blueWeak};
	color: ${semanticColors.text.blue};
`;

const descriptionStyles = css`
	color: ${semanticColors.text.weak};
	margin-top: -${baseSpacing['8Px']};
`;

const listStyles = css`
	width: 100%;
	margin: 0;
	padding: 0;
	list-style: none;
	background: ${semanticColors.bg.base};
	border: 1px solid ${semanticColors.border.strong};
	border-radius: ${semanticRadius.cornerSm};
`;

const emptyStyles = css`
	color: ${semanticColors.text.weak};
`;

const itemStyles = css`
	&:not(:last-of-type) {
		border-bottom: 1px solid ${semanticColors.border.weak};
	}
`;

const itemRowStyles = css`
	display: flex;
	align-items: center;
	gap: ${baseSpacing['16Px']};
	padding: ${semanticSpacing.stackSm};
`;

const itemHeaderStyles = css`
	border-bottom: 1px solid ${semanticColors.border.weak};
`;

const itemGrowStyles = css`
	flex: 1 1 auto;
	min-width: 0;
`;

const itemBodyStyles = css`
	padding: 0 ${semanticSpacing.stackSm} ${semanticSpacing.stackSm};
`;

const countLabel = (count: number) =>
	`${count} ${count === 1 ? 'item' : 'items'}`;

interface ArrayFieldCardProps {
	label: string;
	count: number;
	onAdd: () => void;
	description?: string;
	error?: string;
	readOnly?: boolean;
	/** The `ArrayFieldItem`s, one per entry in the array. */
	children: ReactNode;
}

/**
 * The shared chrome for array fields in the Stand schema form: a heading
 * with a count badge, the list of items (or an empty state) and an
 * "Add new item" button.
 */
export const ArrayFieldCard = ({
	label,
	count,
	onAdd,
	description,
	error,
	readOnly,
	children,
}: ArrayFieldCardProps) => {
	const labelId = useId();

	return (
		<div role="group" aria-labelledby={labelId} css={cardStyles}>
			<div css={headerStyles}>
				<Typography id={labelId} variant="labelFormMd" element="span">
					{label}
				</Typography>
				<Badge size="xs" weight="light" cssOverrides={countBadgeStyles}>
					{countLabel(count)}
				</Badge>
			</div>
			{description && (
				<Typography variant="helpTextFormMd" css={descriptionStyles}>
					{description}
				</Typography>
			)}
			{count === 0 ? (
				<Typography variant="bodySm" css={emptyStyles}>
					No items
				</Typography>
			) : (
				<ul css={listStyles}>{children}</ul>
			)}
			{error && <InlineMessage level="error">{error}</InlineMessage>}
			{!readOnly && (
				<Button variant="secondary" size="xs" icon="add" onPress={onAdd}>
					Add new item
				</Button>
			)}
		</div>
	);
};

interface ArrayFieldItemProps {
	/** Accessible name for the remove button, e.g. "Remove item 1". */
	removeLabel: string;
	onRemove: () => void;
	readOnly?: boolean;
	/** Shown beside the remove button: a heading for records, the input for strings. */
	header: ReactNode;
	/** Rendered beneath the header row, e.g. the record's fields. */
	children?: ReactNode;
}

/** One entry in an `ArrayFieldCard`. */
export const ArrayFieldItem = ({
	removeLabel,
	onRemove,
	readOnly,
	header,
	children,
}: ArrayFieldItemProps) => (
	<li css={itemStyles}>
		<div css={[itemRowStyles, children ? itemHeaderStyles : undefined]}>
			<div css={itemGrowStyles}>{header}</div>
			{!readOnly && (
				<IconButton
					symbol="remove"
					size="sm"
					variant="secondary"
					ariaLabel={removeLabel}
					onPress={onRemove}
				/>
			)}
		</div>
		{children && <div css={itemBodyStyles}>{children}</div>}
	</li>
);
