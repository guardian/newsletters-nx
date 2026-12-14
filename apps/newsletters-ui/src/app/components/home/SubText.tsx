import type { SerializedStyles } from '@emotion/react';
import { Typography } from '@guardian/stand/Typography';
import type { ReactNode } from 'react';
import { subTextStyle } from './home.styles';

/** Weak-coloured small text for the secondary lines in a newsletter row. */
export const SubText = ({
	children,
	dangerouslyOverrideCss,
}: {
	children: ReactNode;
	dangerouslyOverrideCss?: SerializedStyles;
}) => (
	<Typography
		element="span"
		variant="bodySm"
		dangerouslyOverrideCss={
			dangerouslyOverrideCss
				? [subTextStyle, dangerouslyOverrideCss]
				: subTextStyle
		}
	>
		{children}
	</Typography>
);
