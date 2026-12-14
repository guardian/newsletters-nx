import { css } from '@emotion/react';
import { base, semantic } from '@guardian/stand';
import { Tooltip } from '@guardian/stand/Tooltip';
import { Typography } from '@guardian/stand/Typography';
import { until } from '@guardian/stand/utils';
import type { ReactNode } from 'react';

export const listStyles = css`
	display: grid;
	grid-column: 1 / -1;
	grid-template-columns: subgrid;
	margin: 0;

	${until.md} {
		row-gap: ${base.spacing['20Rem']};
	}

	row-gap: ${semantic.spacing.stackSm};
`;

const rowStyles = css`
	display: grid;
	grid-column: 1 / -1;
	grid-template-columns: subgrid;
	align-items: start;
	row-gap: ${semantic.spacing.stackXxs};
`;

const weakTextStyles = css`
	color: ${semantic.colors.text.weak};
`;

const valueStyles = css`
	margin: 0;
	color: ${semantic.colors.text.strong};
	overflow-wrap: anywhere;
`;

const isEmpty = (value: ReactNode) =>
	value === undefined || value === null || value === '';

const labelWithHelpStyles = css`
	display: flex;
	align-items: center;
	gap: ${base.spacing['8Px']};
`;

export const Field = ({
	label,
	help,
	children,
}: {
	label: string;
	/** Shown in a "?" tooltip next to the label */
	help?: string;
	children?: ReactNode;
}) => (
	<div role="group" aria-label={label} css={rowStyles}>
		<Typography
			element="dt"
			variant="bodySm"
			dangerouslyOverrideCss={
				help ? [weakTextStyles, labelWithHelpStyles] : weakTextStyles
			}
		>
			{label}
			{help && <Tooltip>{help}</Tooltip>}
		</Typography>
		<Typography
			element="dd"
			variant="bodySm"
			dangerouslyOverrideCss={valueStyles}
		>
			{isEmpty(children) ? (
				<Typography
					element="span"
					variant="bodyXs"
					dangerouslyOverrideCss={weakTextStyles}
				>
					Not set
				</Typography>
			) : (
				children
			)}
		</Typography>
	</div>
);
