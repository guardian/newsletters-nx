import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Typography } from '@guardian/stand/Typography';
import { from } from '@guardian/stand/utils';
import type { ReactNode } from 'react';
import type { HubEditionHeaderBreadcrumbsProps } from './HubEditionHeaderBreadcrumbs';
import { HubEditionHeaderBreadcrumbs } from './HubEditionHeaderBreadcrumbs';

interface HubEditionHeaderProps {
	title: string;
	breadcrumbs: HubEditionHeaderBreadcrumbsProps;
	children?: ReactNode;
}

const headerStyles = css`
	background-color: ${semantic.colors.bg.raisedLevel2};
	padding: ${semantic.spacing.stackMd};
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackSm};
`;

const headingRowStyles = css`
	display: flex;
	width: 100%;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackSm};
	margin-bottom: 0;

	${from.lg} {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0;
	}
`;

const headingChildrenStyles = css`
	display: flex;
	align-items: center;
	gap: ${semantic.spacing.stackSm};
`;

const headingStyles = css`
	margin: 0;
	overflow-wrap: anywhere;
`;

export const HubEditionHeader = ({
	title,
	breadcrumbs,
	children,
}: HubEditionHeaderProps) => {
	return (
		<header css={headerStyles}>
			<HubEditionHeaderBreadcrumbs {...breadcrumbs} />
			<div css={headingRowStyles}>
				<Typography
					element="h2"
					variant="heading2Xl"
					theme={{ color: semantic.colors.text.strong }}
					dangerouslyOverrideCss={headingStyles}
				>
					{title}
				</Typography>
				{Boolean(children) && <div css={headingChildrenStyles}>{children}</div>}
			</div>
		</header>
	);
};
