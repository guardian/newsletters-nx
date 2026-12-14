import { css } from '@emotion/react';
import { base, semantic } from '@guardian/stand';
import { Badge } from '@guardian/stand/Badge';
import { Link } from '@guardian/stand/Link';
import { LinkButton } from '@guardian/stand/LinkButton';
import { Typography } from '@guardian/stand/Typography';
import type { DraftNewsletterData } from '@newsletters-nx/newsletters-data-client';
import { getDraftSetupProgress } from '@newsletters-nx/newsletters-data-client';
import { RouterProvider as AriaRouterProvider } from 'react-aria-components';
import { useHref, useNavigate } from 'react-router-dom';
import { usePermissions } from '../hooks/user-hooks';
import { getStandSetupStepPath } from '../stand-setup-step-path';
import { SegmentedProgressBar } from './SegmentedProgressBar';

// Sits inside the draft header card, under the name and graphic,
// with a line between each row.
const rowStyles = css`
	padding: ${semantic.spacing.stackMd};
	background-color: ${semantic.colors.bg.raisedLevel2};
	border-bottom: 1px solid ${semantic.colors.border.weak};
`;

const optionalRowStyles = css`
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: ${semantic.spacing.stackXs};
`;

const optionalBadgeStyles = css`
	border-radius: ${semantic.radius.cornerXs};
`;

const actionsStyles = css`
	display: flex;
	flex-flow: row wrap;
	gap: ${semantic.spacing.stackXs};
`;

interface Props {
	draft: DraftNewsletterData;
}

/**
 * How far through set-up a draft is, with links to carry on (or to
 * request launch once every required step is done).
 * Article-based drafts also get a link to their optional article rendering.
 */
export const DraftSetupPanel = ({ draft }: Props) => {
	const navigate = useNavigate();
	const { editEverything } = usePermissions() ?? {};
	const { steps, completed, total, isReadyToLaunch } =
		getDraftSetupProgress(draft);

	const { listId } = draft;
	const canEdit = !!editEverything && typeof listId === 'number';
	const setUpHref = `/drafts/newsletter-data/${listId}`;
	const nextStep = steps.find((step) => !step.isComplete);
	const continueHref = nextStep
		? getStandSetupStepPath(listId, nextStep.id)
		: setUpHref;
	const hasStartedRenderingOptions = draft.renderingOptions !== undefined;

	return (
		<AriaRouterProvider
			navigate={(path) => void navigate(path)}
			useHref={useHref}
		>
			<section aria-label="Draft set-up" css={rowStyles}>
				<SegmentedProgressBar
					label={isReadyToLaunch ? 'Ready to launch' : 'Set-up in progress'}
					completed={completed}
					total={total}
					countLabel={`${completed} of ${total} required steps complete`}
					actions={
						canEdit &&
						(isReadyToLaunch ? (
							<div css={actionsStyles}>
								<LinkButton href={setUpHref} variant="secondary">
									Edit details
								</LinkButton>
								<LinkButton
									href={`/drafts/launch-newsletter/${listId}`}
									variant="primary"
								>
									Request to launch
								</LinkButton>
							</div>
						) : (
							<LinkButton href={continueHref} variant="primary">
								Continue set up
							</LinkButton>
						))
					}
				/>
			</section>

			{draft.category === 'article-based' && (
				<section
					aria-label="Optional set-up"
					css={[rowStyles, optionalRowStyles]}
				>
					<Badge
						color="grey"
						weight="light"
						size="xs"
						theme={{
							color: {
								grey: {
									weight: {
										light: { background: semantic.colors.fill.blueWeak },
									},
								},
							},
							size: {
								xs: {
									padding: {
										top: '0',
										right: base.spacing['6Px'],
										bottom: base.spacing['2Px'],
										left: base.spacing['6Px'],
									},
								},
							},
						}}
						dangerouslyOverrideCss={optionalBadgeStyles}
					>
						Optional
					</Badge>
					{canEdit ? (
						<Link href={`/drafts/newsletter-data-rendering/${listId}`}>
							{hasStartedRenderingOptions
								? 'Edit article rendering'
								: 'Set up article rendering'}
						</Link>
					) : (
						<Typography element="span" variant="bodySm">
							Article rendering
						</Typography>
					)}
					<Typography
						element="span"
						variant="bodySm"
						theme={{ color: semantic.colors.text.weak }}
					>
						You can launch without this.
					</Typography>
				</section>
			)}
		</AriaRouterProvider>
	);
};
