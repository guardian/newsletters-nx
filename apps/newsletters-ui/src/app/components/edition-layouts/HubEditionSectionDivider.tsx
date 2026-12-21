import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Button } from '@guardian/stand/Button';

const hrStyles = css`
	height: 1px;
	border: 1px solid ${semantic.colors.border.weak};
	flex: 1 0 0;
`;

const sectionDividerStyles = css`
	display: flex;
	flex-flow: row nowrap;
	align-items: center;
	gap: ${semantic.spacing.stackSm};
	padding: ${semantic.spacing.stackSm} 0;
`;

interface HubEditionSectionDividerProps {
	onAddSection?: () => void;
	addSectionAriaLabel?: string;
	disabled?: boolean;
}

export const HubEditionSectionDivider = ({
	onAddSection,
	addSectionAriaLabel,
	disabled,
}: HubEditionSectionDividerProps) => {
	return (
		<div css={sectionDividerStyles}>
			<hr css={hrStyles} />
			<Button
				icon={'view_week'}
				variant="tertiary"
				size="sm"
				onClick={onAddSection}
				aria-label={addSectionAriaLabel}
				isDisabled={disabled}
			>
				Add section
			</Button>
			<hr css={hrStyles} />
		</div>
	);
};
