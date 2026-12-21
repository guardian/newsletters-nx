import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Icon } from '@guardian/stand/Icon';
import { Typography } from '@guardian/stand/Typography';
import type {
	DraftNewsletterData,
	NewsletterData,
} from '@newsletters-nx/newsletters-data-client';
import { Link } from 'react-router-dom';
import { formatDraftName, formatPillarCategoryLabel } from '../lib/format';
import { regionNames } from '../lib/region-names';
import { NewsletterStatusBadge } from './NewsletterStatusBadge';
import { NewsletterThumbnail } from './NewsletterThumbnail';

// These widths come from the Figma design and don't match Stand's breakpoints
// (sm 0, md 830, lg 1056). They are explicit here for now and could be added
// to Stand later, at which point these can switch to its `until` helpers.
const STACKED_MAX_WIDTH = '600px';
const MOBILE_MAX_WIDTH = '393px';
const untilStacked = `@media (max-width: ${STACKED_MAX_WIDTH})`;
const untilMobile = `@media (max-width: ${MOBILE_MAX_WIDTH})`;

// "News | Article based | Australia" - anything not set is left out.
const formatLabel = ({ theme, category, regionFocus }: DraftNewsletterData) =>
	[
		formatPillarCategoryLabel(theme, category),
		regionFocus && regionNames[regionFocus],
	]
		.filter(Boolean)
		.join(' | ');

const backLinkStyles = css`
	display: inline-flex;
	align-items: center;
	gap: ${semantic.spacing.stackXxs};
	color: ${semantic.colors.text.strong};
	text-decoration: none;
`;

// The back link, with any page actions (e.g. delete) on the right.
const topRowStyles = css`
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	justify-content: space-between;
	gap: ${semantic.spacing.stackXs};
`;

// Underline the text only, not the arrow icon.
const backLinkTextStyles = css`
	text-decoration: underline;
`;

// Padding is 16px except 24px below, and the graphic stretches to the height
// of the text column (the "graphic" is 120px wide).
// At 600px and below the header stacks into a column, and the graphic is
// hidden at 393px and below.
const headerStyles = css`
	display: flex;
	align-items: stretch;
	justify-content: space-between;
	gap: ${semantic.spacing.stackMd};
	padding: ${semantic.spacing.stackMd} ${semantic.spacing.stackMd} 1.5rem;
	background-color: ${semantic.colors.bg.raisedLevel2};
	border-bottom: 1px solid ${semantic.colors.border.weak};
	border-radius: ${semantic.radius.cornerSm} ${semantic.radius.cornerSm} 0 0;

	${untilStacked} {
		flex-direction: column;
	}
`;

const textStyles = css`
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: ${semantic.spacing.stackXs};
`;

const titleStyles = css`
	margin: 0;
	overflow-wrap: anywhere;
`;

const labelStyles = css`
	margin: 0;
	line-height: 1.5;
`;

const graphicStyles = css`
	flex-shrink: 0;

	${untilStacked} {
		height: 5.2rem;
	}

	${untilMobile} {
		display: none;
	}
`;

export type NewsletterDetailHeaderProps = (
	| { newsletter: NewsletterData; draft?: never }
	| { draft: DraftNewsletterData; newsletter?: never }
) & {
	children?: React.ReactNode;
	/** Shown to the right of the back link. */
	actions?: React.ReactNode;
};

export const NewsletterDetailHeader = ({
	newsletter,
	draft,
	children,
	actions,
}: NewsletterDetailHeaderProps) => {
	const details: DraftNewsletterData = newsletter ?? draft;

	return (
		<>
			<div css={topRowStyles}>
				<Link to="/all" css={backLinkStyles}>
					<Icon symbol="arrow_back" size="sm" />
					<Typography
						element="span"
						variant="headingSm"
						dangerouslyOverrideCss={backLinkTextStyles}
					>
						Back to all newsletters
					</Typography>
				</Link>
				{actions}
			</div>
			<div>
				<header css={headerStyles}>
					<div css={textStyles}>
						{newsletter ? (
							<NewsletterStatusBadge newsletter={newsletter} />
						) : (
							<NewsletterStatusBadge draft={draft} />
						)}
						<Typography
							element="h2"
							variant="heading2Xl"
							theme={{ color: semantic.colors.text.strong }}
							dangerouslyOverrideCss={titleStyles}
						>
							{newsletter ? newsletter.name : formatDraftName(draft)}
						</Typography>
						<Typography
							element="p"
							variant="bodySm"
							theme={{ color: semantic.colors.text.weak }}
							dangerouslyOverrideCss={labelStyles}
						>
							{formatLabel(details)}
						</Typography>
					</div>
					<div css={graphicStyles}>
						<NewsletterThumbnail
							src={details.illustrationCard ?? undefined}
							variant="large"
						/>
					</div>
				</header>
				{children}
			</div>
		</>
	);
};
