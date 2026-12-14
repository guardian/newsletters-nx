import type { SerializedStyles } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Typography } from '@guardian/stand/Typography';
import type { ReactNode } from 'react';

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
		theme={{ color: semantic.colors.text.weak }}
		dangerouslyOverrideCss={dangerouslyOverrideCss}
	>
		{children}
	</Typography>
);
