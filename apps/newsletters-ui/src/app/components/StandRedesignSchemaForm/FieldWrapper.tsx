import { css } from '@emotion/react';
import type { ReactNode } from 'react';

interface Props {
	children: ReactNode;
	explanation?: ReactNode;
}

const wrapperStyles = css`
	max-width: 600px;
`;

export const FieldWrapper = ({ children, explanation }: Props) => (
	<>
		<div css={wrapperStyles}>{children}</div>
		{explanation}
	</>
);
