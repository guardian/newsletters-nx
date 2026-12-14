import { css } from '@emotion/react';
import { base, semantic } from '@guardian/stand';
import { AlertBanner } from '@guardian/stand/AlertBanner';
import { Button } from '@guardian/stand/Button';
import { Typography } from '@guardian/stand/Typography';
import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePermissions } from '../hooks/user-hooks';
import { shouldShowEditOptions } from '../services/authorisation';

type SaveResult = boolean | string;

interface StandPanelProps {
	name: string;
	id?: string;

	/** Displayed in top-right of header */
	actions?: React.ReactNode;

	/** Render editable content using the panel's current edit state. */
	children?: React.ReactNode | ((isEditing: boolean) => React.ReactNode);

	/** Return true on success, an error message on failure, or false for the generic error. */
	onSave?: () => SaveResult | Promise<SaveResult>;

	/**
	 * Runs before saving; return true to continue or an error message to stop without scrolling.
	 * While a validation error is shown it also re-runs on each render so the error hides once fixed.
	 */
	onValidate?: () => true | string;

	/** Discard the pending values when editing is cancelled. */
	onCancel?: () => void;

	/** Populate the editable fields with the latest in memory state values */
	onEdit?: () => void;

	/**
	 * Pass the parent grid's columns through to the body (CSS subgrid), so
	 * content lines up across panels. The parent must be a grid.
	 */
	subgrid?: boolean;
}

const wrapperStyle = css`
	display: flex;
	flex-flow: column nowrap;
`;

const subgridStyle = css`
	display: grid;
	grid-column: 1 / -1;
	grid-template-columns: subgrid;
`;

const subgridHeadStyle = css`
	grid-column: 1 / -1;
`;

const headStyle = css`
	padding: ${base.spacing['8Rem']} ${base.spacing['16Rem']};
	display: flex;
	flex-flow: row nowrap;
	justify-content: space-between;
	align-items: center;
	background: ${semantic.colors.fill.neutralWeak};
	min-height: ${base.sizing.size48Px};

	/** border **/
	border-radius: ${semantic.radius.cornerSm} ${semantic.radius.cornerSm} 0 0;
	border: 1px solid ${semantic.colors.border.weak};
`;

const bodyStyle = css`
	padding: ${base.spacing['16Rem']};
	min-height: ${base.sizing.size16Rem};
	flex: 1 0 auto;

	/** border **/
	border-radius: 0 0 ${semantic.radius.cornerSm} ${semantic.radius.cornerSm};

	border: 1px solid ${semantic.colors.border.weak};
	border-top: none;
`;

const actionsStyle = css`
	display: flex;
	align-items: center;
	gap: ${base.spacing['12Px']};
	margin-left: auto;
`;

const footerStyle = css`
	grid-column: 1 / -1;
	margin-top: ${base.spacing['16Rem']};
	margin-inline: -${base.spacing['16Rem']};
	padding: ${base.spacing['16Px']} ${base.spacing['16Rem']} 0;
	border-top: 1px solid ${semantic.colors.border.weak};
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	gap: ${base.spacing['12Px']};
`;

const buttonsStyle = css`
	display: flex;
	gap: ${base.spacing['12Px']};
`;

const errorWrapperStyle = css`
	width: 100%;
	max-width: 350px;
`;

const errorContentStyle = css`
	flex: 1;
`;

const errorListStyle = css`
	margin: 0;
	padding-left: ${base.spacing['20Px']};
`;

const defaultSaveError =
	'Changes could not be saved. Your edits have been kept. Please try again.';

const formStyle = css`
	display: grid;
	grid-column: 1 / -1;
	grid-template-columns: subgrid;
	min-width: 0;
`;

const fieldsStyle = css`
	display: contents;
	border: 0;
	padding: 0;
	margin: 0;
	min-width: 0;
`;

const EditableStandPanel = ({
	children,
	actions,
	onSave,
	onValidate,
	onCancel,
	onEdit,
	...props
}: StandPanelProps & { onSave: NonNullable<StandPanelProps['onSave']> }) => {
	const permissions = usePermissions();
	const canEdit = shouldShowEditOptions(permissions) === true;
	const [isEditing, setIsEditing] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string>();
	const [validationError, setValidationError] = useState<string>();
	// Only Save shows a validation error; later field checks may update or clear it but never re-show it.
	if (validationError !== undefined) {
		const validation = onValidate?.() ?? true;
		const nextError = validation === true ? undefined : validation;
		if (nextError !== validationError) {
			setValidationError(nextError);
		}
	}
	const visibleError = validationError ?? error;
	const saving = useRef(false);
	const form = useRef<HTMLFormElement>(null);
	const wasEditing = useRef(false);

	const scrollToPanel = () => {
		form.current?.closest('section')?.scrollIntoView({ block: 'start' });
	};

	useLayoutEffect(() => {
		if (wasEditing.current && !isEditing) {
			scrollToPanel();
		}
		wasEditing.current = isEditing;
	}, [isEditing]);

	// Browsers show their own confirmation; pages cannot customise its contents.
	useEffect(() => {
		if (!isEditing) {
			return;
		}
		const warnAboutUnsavedEdits = (event: BeforeUnloadEvent) => {
			event.preventDefault();
			// Older browsers require returnValue to show the confirmation.
			event.returnValue = '';
		};
		window.addEventListener('beforeunload', warnAboutUnsavedEdits);
		return () => {
			window.removeEventListener('beforeunload', warnAboutUnsavedEdits);
		};
	}, [isEditing]);

	const save = async () => {
		if (saving.current || !canEdit) {
			return;
		}
		setError(undefined);
		const validation = onValidate?.() ?? true;
		setValidationError(validation === true ? undefined : validation);
		if (validation !== true) {
			return;
		}
		scrollToPanel();
		saving.current = true;
		setIsSaving(true);
		setError(undefined);
		try {
			const result = await onSave();
			if (result === true) {
				setIsEditing(false);
			} else {
				setError(
					typeof result === 'string' && result.trim()
						? result
						: defaultSaveError,
				);
			}
		} catch (error) {
			console.error('Failed to save panel changes', error);
			setError(defaultSaveError);
		} finally {
			saving.current = false;
			setIsSaving(false);
		}
	};

	return (
		<StandPanel
			{...props}
			actions={
				<div css={actionsStyle}>
					{actions}
					{canEdit &&
						(isEditing ? (
							<Typography
								element="span"
								variant="bodySm"
								theme={{ color: semantic.colors.text.weak }}
							>
								Editing
							</Typography>
						) : (
							<Button
								variant="tertiary"
								size="xs"
								onPress={() => {
									onEdit?.();
									setError(undefined);
									setValidationError(undefined);
									setIsEditing(true);
								}}
							>
								Edit
							</Button>
						))}
				</div>
			}
		>
			<form
				ref={form}
				css={formStyle}
				onSubmit={(event) => {
					event.preventDefault();
					if (isEditing) {
						void save();
					}
				}}
			>
				<fieldset css={fieldsStyle} disabled={isSaving || !canEdit}>
					{typeof children === 'function' ? children(isEditing) : children}
				</fieldset>
				{isEditing && (
					<>
						<div css={footerStyle}>
							{visibleError && (
								<div role="alert" css={errorWrapperStyle}>
									<AlertBanner
										level="error"
										showIcon
										theme={{
											shared: {
												height: 'auto',
												padding: {
													top: semantic.spacing.stackSm,
													bottom: semantic.spacing.stackSm,
												},
											},
										}}
									>
										<div css={errorContentStyle}>
											<Typography element="p" variant="bodyBoldSm">
												Unable to save changes
											</Typography>
											<ul css={errorListStyle}>
												<li>{visibleError}</li>
											</ul>
										</div>
									</AlertBanner>
								</div>
							)}
							<div css={buttonsStyle}>
								<Button
									type="button"
									variant="tertiary"
									size="sm"
									isDisabled={isSaving}
									onPress={() => {
										onCancel?.();
										setIsEditing(false);
										setError(undefined);
										setValidationError(undefined);
									}}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									variant="primary"
									size="sm"
									isDisabled={isSaving || !canEdit}
								>
									{isSaving ? 'Saving changes...' : 'Save changes'}
								</Button>
							</div>
						</div>
					</>
				)}
			</form>
		</StandPanel>
	);
};

export const StandPanel = ({
	id,
	children,
	name,
	actions,
	subgrid = false,
	onSave,
	onValidate,
	onCancel,
	onEdit,
}: StandPanelProps) => {
	if (onSave) {
		return (
			<EditableStandPanel
				id={id}
				name={name}
				actions={actions}
				subgrid={subgrid}
				onSave={onSave}
				onValidate={onValidate}
				onCancel={onCancel}
				onEdit={onEdit}
			>
				{children}
			</EditableStandPanel>
		);
	}
	return (
		<section
			id={id}
			css={[wrapperStyle, subgrid && subgridStyle]}
			aria-label={name}
		>
			<header css={[headStyle, subgrid && subgridHeadStyle]}>
				<Typography element="h3" variant="bodyBoldMd">
					{name}
				</Typography>
				{actions}
			</header>
			<div css={[bodyStyle, subgrid && subgridStyle]}>
				{typeof children === 'function' ? children(false) : children}
			</div>
		</section>
	);
};
