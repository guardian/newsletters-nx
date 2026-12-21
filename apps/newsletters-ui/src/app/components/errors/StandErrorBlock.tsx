import { css } from '@emotion/react';
import { base, semantic } from '@guardian/stand';
import { Button } from '@guardian/stand/Button';
import type { IconTheme } from '@guardian/stand/Icon';
import { Icon } from '@guardian/stand/Icon';
import { Typography } from '@guardian/stand/Typography';
import { from } from '@guardian/stand/utils';
import type { ReactNode } from 'react';
import { useId } from 'react';
import { useNavigate } from 'react-router-dom';

export interface StandErrorBlockProps {
	title: string;
	description?: ReactNode;
	backText: string;
}

const blockStyle = css`
	display: flex;
	flex-flow: column nowrap;
	gap: ${base.spacing['24Px']};
	border: ${semantic.sizing.border.default} dashed
		${semantic.colors.border.weak};
	align-items: center;

	padding: ${base.spacing['24Px']};

	${from.md} {
		padding: ${base.spacing['40Px']};
	}
`;

const blockTextStyle = css`
	display: flex;
	flex-flow: column nowrap;
	align-items: center;
	text-align: center;
	gap: ${semantic.spacing.stackXs};
`;

/** Custom theme to increase size of flag icon */
const flagTheme: Partial<IconTheme> = {
	/** Especially big flag */
	lg: {
		size: base.sizing.size40Rem,
	},
};

export const StandErrorBlock = ({
	title,
	description,
	backText,
}: StandErrorBlockProps) => {
	const headingId = useId();

	const navigate = useNavigate();
	const goBack = () => void navigate(-1);

	return (
		<section css={blockStyle} aria-labelledby="">
			<div css={blockTextStyle}>
				<Icon symbol="flag" size="lg" theme={flagTheme} />
				<Typography id={headingId} element="h1" variant="headingXl">
					{title}
				</Typography>
				{description}
			</div>
			<Button icon="arrow_back" onClick={goBack}>
				{backText}
			</Button>
		</section>
	);
};
