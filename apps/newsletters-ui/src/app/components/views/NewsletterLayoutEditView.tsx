import { css } from '@emotion/react';
import {
	baseSpacing,
	semanticColors,
	semanticRadius,
	semanticSpacing,
} from '@guardian/stand';
import { AlertBanner } from '@guardian/stand/AlertBanner';
import { Button } from '@guardian/stand/Button';
import { Layout } from '@guardian/stand/Layout';
import { Typography } from '@guardian/stand/Typography';
import type { NewsletterData } from '@newsletters-nx/newsletters-data-client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Navigate,
	useBeforeUnload,
	useBlocker,
	useLoaderData,
	useNavigate,
} from 'react-router-dom';
import { saveNewsletterLayout } from '../../api-requests/save-newsletter-layout';
import type { LayoutSettings } from '../../lib/newsletter-layout';
import {
	changedLayoutSettingKeys,
	hasNewsletterLayout,
	initialLayoutSettings,
	isLayoutEditorEnabled,
	layoutSettingErrors,
	newsletterLayoutPath,
} from '../../lib/newsletter-layout';
import {
	layoutEditorSideBySide,
	layoutEditorStacked,
} from '../../lib/stand-layout';
import type { NewsletterLayoutEditData } from '../../loaders/newsletter-layout';
import { DiscardLayoutChangesDialog } from '../edition-layouts/DiscardLayoutChangesDialog';
import { NewsletterDetailHeader } from '../NewsletterDetailHeader';
import type { ChangeLayoutSetting } from '../NewsletterLayoutFields';
import { NewsletterLayoutFields } from '../NewsletterLayoutFields';
import { NewsletterLayoutPreview } from '../NewsletterLayoutPreview';
import { spacerStyles } from './NewsletterDetailPageView';

// Wait for a pause in editing before rendering a new preview.
const PREVIEW_DELAY_MS = 300;

const mainStyles = css`
	box-sizing: border-box;
	width: 100%;
	min-width: 0;
	max-width: 1280px;
	margin-inline: auto;
	padding: ${baseSpacing['24Px']};
	@media (max-width: 393px) {
		padding-inline: ${semanticSpacing.stackSm};
	}
`;

// While the options and preview are side by side, the page fills the space
// under the top bar: the options scroll on their own, and the preview scrolls
// the email inside its frame. The bottom padding matches the sides.
const editorMainStyles = css`
	${layoutEditorSideBySide} {
		min-height: 0;
	}
`;

const formStyles = css`
	min-width: 0;
	${layoutEditorSideBySide} {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
	}
	background: ${semanticColors.bg.base};
	border: 1px solid ${semanticColors.border.weak};
	border-radius: ${semanticRadius.cornerSm};
`;

// Lets the fieldset disable every control while saving without adding a box.
const fieldsetStyles = css`
	display: contents;
`;

const headingStyles = css`
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	align-items: center;
	gap: ${semanticSpacing.stackSm};
	padding: ${semanticSpacing.stackMd};
	border-bottom: 1px solid ${semanticColors.border.weak};
	h1,
	p {
		margin: 0;
	}
	p {
		margin-top: ${semanticSpacing.stackXs};
		color: ${semanticColors.text.weak};
	}
`;

const actionStyles = css`
	display: flex;
	gap: ${semanticSpacing.stackMd};
`;

const errorStyles = css`
	margin: ${semanticSpacing.stackMd} ${semanticSpacing.stackMd} 0;
`;

const columnsStyles = css`
	display: grid;
	grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
	${layoutEditorSideBySide} {
		flex: 1;
		min-height: 0;
		/* Keeps each column to the space left, so long options scroll. */
		grid-template-rows: minmax(0, 1fr);
	}
	${layoutEditorStacked} {
		grid-template-columns: minmax(0, 1fr);
	}
`;

const optionsStyles = css`
	min-width: 0;
	padding-inline: ${semanticSpacing.stackMd};
	background: ${semanticColors.bg.raisedLevel2};
	${layoutEditorSideBySide} {
		overflow-y: auto;
		overscroll-behavior: contain;
	}
`;

const previewStyles = css`
	min-width: 0;
	padding: ${semanticSpacing.stackMd};
	border-inline-start: 1px solid ${semanticColors.border.weak};
	/* The preview fills the column and scrolls the email itself, so the column
	 * never scrolls. */
	${layoutEditorSideBySide} {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	${layoutEditorStacked} {
		border-inline-start: 0;
		border-top: 1px solid ${semanticColors.border.weak};
	}
`;

const useDebouncedValue = <T,>(value: T, delayMs: number) => {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delayMs);
		return () => clearTimeout(timeout);
	}, [value, delayMs]);
	return debounced;
};

const Editor = ({ newsletter }: { newsletter: NewsletterData }) => {
	const navigate = useNavigate();
	const layoutPath = newsletterLayoutPath(newsletter.identityName, 'layout');
	const [initial] = useState(() =>
		initialLayoutSettings(newsletter.renderingOptions),
	);
	const [settings, setSettings] = useState<LayoutSettings>(initial);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string>();
	// Set when saving is tried with errors, so every error is shown.
	const [showAllErrors, setShowAllErrors] = useState(false);
	// Set just before leaving after a save, so the editor isn't warned.
	const saved = useRef(false);
	const dirty = changedLayoutSettingKeys(initial, settings).length > 0;
	const errors = layoutSettingErrors(initial, settings);
	const invalid = Object.keys(errors).length > 0;

	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			dirty &&
			!saved.current &&
			currentLocation.pathname !== nextLocation.pathname,
	);
	useBeforeUnload((event) => {
		if (dirty && !saved.current) {
			event.preventDefault();
		}
	});

	const previewSettings = useDebouncedValue(settings, PREVIEW_DELAY_MS);
	const previewNewsletter = useMemo(
		() => ({
			...newsletter,
			renderingOptions: { ...newsletter.renderingOptions, ...previewSettings },
		}),
		[newsletter, previewSettings],
	);

	const onChange: ChangeLayoutSetting = (key, value) => {
		setSettings((current) => ({ ...current, [key]: value }));
	};

	const save = async () => {
		if (saving || !dirty) {
			return;
		}
		if (invalid) {
			setShowAllErrors(true);
			return;
		}
		setSaving(true);
		setSaveError(undefined);
		const result = await saveNewsletterLayout(newsletter, initial, settings);
		setSaving(false);
		if (!result.ok) {
			setSaveError(result.message);
			return;
		}
		saved.current = true;
		void navigate(layoutPath);
	};

	return (
		<>
			<form
				noValidate
				aria-label="Edit newsletter layout"
				css={formStyles}
				onSubmit={(event) => {
					event.preventDefault();
					void save();
				}}
			>
				<fieldset disabled={saving} css={fieldsetStyles}>
					<header css={headingStyles}>
						<div>
							<Typography element="h1" variant="heading2Xl">
								Edit newsletter layout
							</Typography>
							<Typography element="p" variant="bodyMd">
								How your template will look (see Composer for full preview)
							</Typography>
						</div>
						<div css={actionStyles}>
							<Button
								variant="tertiary"
								size="lg"
								isDisabled={saving}
								onPress={() => void navigate(layoutPath)}
							>
								Cancel
							</Button>
							<Button type="submit" size="lg" isDisabled={!dirty || saving}>
								{saving ? 'Saving…' : 'Save layout'}
							</Button>
						</div>
					</header>
					{saveError && (
						<div role="alert" css={errorStyles}>
							<AlertBanner level="error" showIcon>
								{saveError}
							</AlertBanner>
						</div>
					)}
					<div css={columnsStyles}>
						<div role="group" aria-label="Layout options" css={optionsStyles}>
							<NewsletterLayoutFields
								settings={settings}
								onChange={onChange}
								errors={errors}
								errorDisplay={showAllErrors ? 'all' : 'afterEdit'}
							/>
						</div>
						<div css={previewStyles}>
							<NewsletterLayoutPreview
								newsletter={previewNewsletter}
								fillHeight
							/>
						</div>
					</div>
				</fieldset>
			</form>
			<DiscardLayoutChangesDialog
				isOpen={blocker.state === 'blocked'}
				onKeepEditing={() => blocker.reset?.()}
				onDiscard={() => blocker.proceed?.()}
			/>
		</>
	);
};

export const NewsletterLayoutEditView = () => {
	const { newsletter, canEdit } = useLoaderData<NewsletterLayoutEditData>();
	if (!newsletter) {
		return (
			<Layout.Main css={mainStyles}>
				<p>Newsletter not found.</p>
			</Layout.Main>
		);
	}
	const id = newsletter.identityName;
	if (!hasNewsletterLayout(newsletter.category)) {
		return <Navigate to={newsletterLayoutPath(id, 'details')} replace />;
	}
	if (!canEdit || !isLayoutEditorEnabled()) {
		return <Navigate to={newsletterLayoutPath(id, 'layout')} replace />;
	}
	return (
		<Layout.Main
			paddingBottom={false}
			css={[mainStyles, spacerStyles, editorMainStyles]}
		>
			<NewsletterDetailHeader newsletter={newsletter} />
			<Editor key={newsletter.listId} newsletter={newsletter} />
		</Layout.Main>
	);
};
