import { css } from '@emotion/react';
import { semantic } from '@guardian/stand';
import { Checkbox } from '@guardian/stand/Checkbox';
import { Option, Select } from '@guardian/stand/Select';
import { TextInput } from '@guardian/stand/TextInput';
import { Typography } from '@guardian/stand/Typography';
import {
	renderingOptionsSchema,
	themeEnumSchema,
} from '@newsletters-nx/newsletters-data-client';
import type { FC, ReactNode } from 'react';
import { useId, useState } from 'react';
import type { ZodObject, ZodRawShape } from 'zod';
import { humanize } from '../lib/format';
import {
	automatedFrontItemSchema,
	layoutFunctionLabels,
	readMoreItemSchema,
} from '../lib/newsletter-layout';
import type {
	LayoutSettingErrors,
	LayoutSettingKey,
	LayoutSettings,
	SubheadingSettingKey,
} from '../lib/newsletter-layout';
import { isPrimitiveRecordArray } from '../util';
import { fieldPanelStyles } from './StandRedesignSchemaForm/ArrayFieldCard';
import { ArrayInput } from './StandRedesignSchemaForm/ArrayInput';
import { SchemaRecordArrayInput } from './StandRedesignSchemaForm/SchemaRecordArrayInput';

export type ErrorDisplay = 'afterEdit' | 'all';

export type ChangeLayoutSetting = <K extends LayoutSettingKey>(
	key: K,
	value: LayoutSettings[K],
) => void;

export interface NewsletterLayoutFieldsProps {
	settings: LayoutSettings;
	onChange: ChangeLayoutSetting;
	/** Errors in the changed settings. */
	errors?: LayoutSettingErrors;
	/** When errors show: after the editor has edited and left a field, or in every field. */
	errorDisplay?: ErrorDisplay;
}

const groupStyles = css`
	display: flex;
	flex-direction: column;
	gap: ${semantic.spacing.stackSm};
	padding-block: ${semantic.spacing.stackMd};
	& + & {
		border-top: 1px solid ${semantic.colors.border.weak};
	}
`;

const groupHeadingStyles = css`
	display: flex;
	flex-direction: column;
	gap: ${semantic.spacing.stackXs};
`;

const groupTitleStyles = css`
	margin: 0;
`;

const groupDescriptionStyles = css`
	margin: 0;
`;

const FieldGroup = ({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children?: ReactNode;
}) => (
	<section aria-label={title} css={groupStyles}>
		<div css={groupHeadingStyles}>
			<Typography
				element="h2"
				variant="headingXl"
				dangerouslyOverrideCss={groupTitleStyles}
			>
				{title}
			</Typography>
			{description && (
				<Typography
					element="p"
					variant="helpTextFormMd"
					theme={{ color: semantic.colors.text.weak }}
					dangerouslyOverrideCss={groupDescriptionStyles}
				>
					{description}
				</Typography>
			)}
		</div>
		{children}
	</section>
);

// A field in its own raised panel, as in the Body options design.
const panelStyles = css`
	align-items: stretch;
	gap: ${semantic.spacing.stackXs};
`;

const FieldPanel = ({
	label,
	children,
}: {
	/** A heading for the panel, when the field inside has no label of its own. */
	label?: string;
	children: ReactNode;
}) => {
	const labelId = useId();
	return (
		<div
			role={label ? 'group' : undefined}
			aria-labelledby={label ? labelId : undefined}
			css={[fieldPanelStyles, panelStyles]}
		>
			{label && (
				<Typography id={labelId} variant="labelFormMd" element="span">
					{label}
				</Typography>
			)}
			{children}
		</div>
	);
};

// The option for no setting, so the template's default is used.
const NONE = 'none';

const PaletteOverrideField = ({
	settings,
	onChange,
}: NewsletterLayoutFieldsProps) => (
	<Select
		label="Palette override"
		value={settings.paletteOverride ?? NONE}
		// None isn't a theme, so it parses to undefined and clears the override.
		onChange={(key) =>
			onChange('paletteOverride', themeEnumSchema.safeParse(key).data)
		}
	>
		<Option id={NONE}>None</Option>
		{themeEnumSchema.options.map((theme) => (
			<Option key={theme} id={theme}>
				{humanize(theme)}
			</Option>
		))}
	</Select>
);

const heroOptions = [
	{ key: 'displayDate', label: 'Show date' },
	{ key: 'displayStandfirst', label: 'Show standfirst' },
	{ key: 'displayImageCaptions', label: 'Show image captions' },
	{ key: 'darkHeadlineBackground', label: 'Dark headline background' },
] as const satisfies ReadonlyArray<{ key: LayoutSettingKey; label: string }>;

const HeroOptionFields = ({
	settings,
	onChange,
}: NewsletterLayoutFieldsProps) =>
	heroOptions.map(({ key, label }) => (
		<Checkbox
			key={key}
			isSelected={settings[key] ?? false}
			onChange={(isSelected) => onChange(key, isSelected)}
		>
			{label}
		</Checkbox>
	));

const bulletListStyleSchema = renderingOptionsSchema.shape.bulletListStyle;

const BulletListStyleField = ({
	settings,
	onChange,
}: NewsletterLayoutFieldsProps) => (
	<FieldPanel>
		<Select
			label="Bullet list style"
			fluid
			value={settings.bulletListStyle ?? NONE}
			// None isn't a style, so it parses to undefined and the template decides.
			onChange={(key) =>
				onChange('bulletListStyle', bulletListStyleSchema.safeParse(key).data)
			}
		>
			<Option id={NONE}>None</Option>
			{bulletListStyleSchema.unwrap().options.map((style) => (
				<Option key={style} id={style}>
					{humanize(style)}
				</Option>
			))}
		</Select>
	</FieldPanel>
);

const BreakingNewsField = ({
	settings,
	onChange,
}: NewsletterLayoutFieldsProps) => (
	<FieldPanel label="Breaking news">
		<Checkbox
			isSelected={settings.includeBreakingNews ?? false}
			onChange={(isSelected) => onChange('includeBreakingNews', isSelected)}
		>
			Include breaking news section
		</Checkbox>
	</FieldPanel>
);

const subheadingFields = [
	{
		key: 'linkListSubheading',
		label: 'Link list sections',
		description: 'Sections under these subheadings are shown as link lists.',
	},
	{
		key: 'questionBlockSubheading',
		label: 'Question block sections',
		description:
			'Sections under these subheadings are shown as question blocks.',
	},
	{
		key: 'podcastSubheading',
		label: 'Podcast sections',
		description: 'Sections under these subheadings are shown as podcasts.',
	},
	{
		key: 'darkThemeSubheading',
		label: 'Dark subheading sections',
		description: 'Sections under these subheadings have a dark background.',
	},
] as const satisfies ReadonlyArray<{
	key: SubheadingSettingKey;
	label: string;
	description: string;
}>;

const SubheadingField = ({
	settings,
	onChange,
	errors,
	errorDisplay = 'afterEdit',
	field: { key, label, description },
}: NewsletterLayoutFieldsProps & {
	field: (typeof subheadingFields)[number];
}) => {
	// Wait until the editor leaves a subheading, so a new one isn't an error
	// before they have typed it.
	const [left, setLeft] = useState(false);
	const error = left || errorDisplay === 'all' ? errors?.[key] : undefined;
	return (
		<div
			onBlur={(event) => {
				if (event.target instanceof HTMLInputElement) {
					setLeft(true);
				}
			}}
		>
			<ArrayInput
				label={label}
				description={description}
				placeholder="Section title"
				data={settings[key] ?? []}
				// With no subheadings left, the setting is removed.
				change={(subheadings) =>
					onChange(key, subheadings.length > 0 ? subheadings : undefined)
				}
				validationWarning={error}
			/>
		</div>
	);
};

const sectionFields = [
	{
		key: 'readMoreSections',
		label: '"Read more" sections',
		description: 'Sections that link out to a part of the site, such as /food.',
		recordSchema: readMoreItemSchema,
	},
	{
		key: 'automatedFrontSections',
		label: 'Automated Fronts sections',
		description: 'Sections that pull in articles from a front.',
		recordSchema: automatedFrontItemSchema,
		optionLabels: { partBuilderFunction: layoutFunctionLabels },
	},
] as const satisfies ReadonlyArray<{
	key: LayoutSettingKey;
	label: string;
	description: string;
	recordSchema: ZodObject<ZodRawShape>;
	optionLabels?: Record<string, Record<string, string>>;
}>;

const SectionField = ({
	settings,
	onChange,
	errorDisplay,
	field,
}: NewsletterLayoutFieldsProps & {
	field: (typeof sectionFields)[number];
}) => (
	<SchemaRecordArrayInput
		label={field.label}
		description={field.description}
		value={settings[field.key] ?? []}
		recordSchema={field.recordSchema}
		optionLabels={'optionLabels' in field ? field.optionLabels : undefined}
		inputHandler={(sections) => {
			if (!isPrimitiveRecordArray(sections)) {
				return;
			}
			// With no sections left, the setting is removed. Sections may be
			// incomplete while being edited; their errors block saving.
			onChange(
				field.key,
				sections.length > 0
					? (sections as LayoutSettings[typeof field.key])
					: undefined,
			);
		}}
		// Each section shows a field's error once it's edited, or all of them
		// once saving is tried.
		showErrors={errorDisplay === 'all'}
	/>
);

const bodyFieldsStyles = css`
	display: flex;
	flex-direction: column;
	gap: ${semantic.spacing.stackMd};
`;

const BodyOptionFields = (props: NewsletterLayoutFieldsProps) => (
	<div css={bodyFieldsStyles}>
		<BulletListStyleField {...props} />
		<BreakingNewsField {...props} />
		{subheadingFields.map((field) => (
			<SubheadingField key={field.key} {...props} field={field} />
		))}
		{sectionFields.map((field) => (
			<SectionField key={field.key} {...props} field={field} />
		))}
	</div>
);

const ContactEmailField = ({
	settings,
	onChange,
	errors,
	errorDisplay = 'afterEdit',
}: NewsletterLayoutFieldsProps) => {
	// Wait until the editor leaves the field, so they aren't told off mid-typing.
	const [left, setLeft] = useState(false);
	const error =
		left || errorDisplay === 'all' ? errors?.contactEmail : undefined;
	return (
		<TextInput
			label="Custom footer email"
			type="email"
			fluid
			value={settings.contactEmail ?? ''}
			// Emails have no spaces, and a blank field removes the custom email.
			onChange={(value) => onChange('contactEmail', value.trim() || undefined)}
			onBlur={() => setLeft(true)}
			isInvalid={Boolean(error)}
			validationBehavior="aria"
			error={error}
		/>
	);
};

/**
 * The groups of layout options, in the order of the design. The fields in
 * each group are added separately and use `settings` and `onChange`.
 */
export const NewsletterLayoutFields: FC<NewsletterLayoutFieldsProps> = (
	props,
) => (
	<>
		<FieldGroup title="Overall theme">
			<PaletteOverrideField {...props} />
		</FieldGroup>
		<FieldGroup title="Hero options">
			<HeroOptionFields {...props} />
		</FieldGroup>
		<FieldGroup
			title="Body options"
			description="Controls body section options of the newsletter"
		>
			<BodyOptionFields {...props} />
		</FieldGroup>
		<FieldGroup title="Footer options">
			<ContactEmailField {...props} />
		</FieldGroup>
	</>
);
