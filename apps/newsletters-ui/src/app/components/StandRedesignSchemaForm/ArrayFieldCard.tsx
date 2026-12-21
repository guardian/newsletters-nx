import { css } from '@emotion/react';
import { base, semantic } from '@guardian/stand';
import { Badge } from '@guardian/stand/Badge';
import { Button } from '@guardian/stand/Button';
import { IconButton } from '@guardian/stand/IconButton';
import { InlineMessage } from '@guardian/stand/InlineMessage';
import { Tooltip } from '@guardian/stand/Tooltip';
import { Typography } from '@guardian/stand/Typography';
import type { ReactNode } from 'react';
import { useId } from 'react';

/** The raised panel that holds a field, as used for array fields. */
export const fieldPanelStyles = css`
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackMd};
	padding: ${base.spacing['16Px']};
	background: ${semantic.colors.bg.raisedLevel1};
	border: 1px solid ${semantic.colors.border.weak};
	border-radius: ${semantic.radius.cornerSm};
`;

const headerStyles = css`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: ${base.spacing['8Px']};
	width: 100%;
`;

const countBadgeStyles = css`
	flex-shrink: 0;
`;

const labelStyles = css`
	display: flex;
	align-items: center;
	gap: ${base.spacing['4Px']};
`;

const listStyles = css`
	width: 100%;
	margin: 0;
	padding: 0;
	list-style: none;
`;

// Records are boxed, so each one's fields are kept together.
const boxedListStyles = css`
	border: 1px solid ${semantic.colors.border.strong};
	border-radius: ${semantic.radius.cornerSm};
`;

// Single values are rows of an input and its remove button.
const plainListStyles = css`
	display: flex;
	flex-direction: column;
	gap: ${semantic.spacing.stackMd};
`;

const boxedItemStyles = css`
	&:not(:last-of-type) {
		border-bottom: 1px solid ${semantic.colors.border.weak};
	}
`;

const itemRowStyles = css`
	display: flex;
	align-items: center;
	gap: ${base.spacing['16Px']};
	padding: ${semantic.spacing.stackSm};
`;

const plainItemRowStyles = css`
	display: flex;
	align-items: flex-end;
	gap: ${base.spacing['10Px']};
`;

const itemHeaderStyles = css`
	border-bottom: 1px solid ${semantic.colors.border.weak};
`;

const itemGrowStyles = css`
	flex: 1 1 auto;
	min-width: 0;
`;

const itemBodyStyles = css`
	padding: ${semantic.spacing.stackSm};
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
	/**
	 * List the items as plain rows rather than boxed, for arrays of single
	 * values. Use with `plain` `ArrayFieldItem`s.
	 */
	plain?: boolean;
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
	plain,
	children,
}: ArrayFieldCardProps) => {
	const labelId = useId();

	return (
		<div role="group" aria-labelledby={labelId} css={fieldPanelStyles}>
			<div css={headerStyles}>
				<span css={labelStyles}>
					<Typography id={labelId} variant="labelFormMd" element="span">
						{label}
					</Typography>
					{description && <Tooltip>{description}</Tooltip>}
				</span>
				<Badge
					size="xs"
					color="green"
					weight="light"
					theme={{
						color: {
							green: {
								weight: {
									light: {
										background: semantic.colors.fill.blueWeak,
										color: semantic.colors.text.blue,
									},
								},
							},
						},
					}}
					dangerouslyOverrideCss={countBadgeStyles}
				>
					{countLabel(count)}
				</Badge>
			</div>
			{count === 0 ? (
				<Typography
					variant="bodySm"
					theme={{ color: semantic.colors.text.weak }}
				>
					No items
				</Typography>
			) : (
				<ul css={[listStyles, plain ? plainListStyles : boxedListStyles]}>
					{children}
				</ul>
			)}
			{error && <InlineMessage level="error">{error}</InlineMessage>}
			{!readOnly && (
				<Button variant="tertiary" size="xs" icon="add" onPress={onAdd}>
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
	/** A plain row, for a single value in a `plain` `ArrayFieldCard`. */
	plain?: boolean;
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
	plain,
	header,
	children,
}: ArrayFieldItemProps) => (
	<li css={plain ? undefined : boxedItemStyles}>
		<div
			css={
				plain
					? plainItemRowStyles
					: [itemRowStyles, children ? itemHeaderStyles : undefined]
			}
		>
			<div css={itemGrowStyles}>{header}</div>
			{!readOnly && (
				<IconButton
					symbol="remove"
					// The same height as the input beside it.
					size={plain ? 'md' : 'sm'}
					variant="tertiary"
					ariaLabel={removeLabel}
					onPress={onRemove}
				/>
			)}
		</div>
		{children && <div css={itemBodyStyles}>{children}</div>}
	</li>
);
