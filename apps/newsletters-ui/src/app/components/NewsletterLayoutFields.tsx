import { css } from '@emotion/react';
import { semanticColors, semanticSpacing } from '@guardian/stand';
import { Checkbox } from '@guardian/stand/Checkbox';
import { Option, Select } from '@guardian/stand/Select';
import { TextInput } from '@guardian/stand/TextInput';
import { Typography } from '@guardian/stand/Typography';
import { themeEnumSchema } from '@newsletters-nx/newsletters-data-client';
import type { FC, ReactNode } from 'react';
import { useState } from 'react';
import { humanize } from '../lib/format';
import type {
	LayoutSettingErrors,
	LayoutSettingKey,
	LayoutSettings,
} from '../lib/newsletter-layout';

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
	gap: ${semanticSpacing.stackSm};
	padding-block: ${semanticSpacing.stackMd};
	& + & {
		border-top: 1px solid ${semanticColors.border.weak};
	}
	h2 {
		margin: 0;
	}
`;

const FieldGroup = ({
	title,
	children,
}: {
	title: string;
	children?: ReactNode;
}) => (
	<section aria-label={title} css={groupStyles}>
		<Typography element="h2" variant="headingXl">
			{title}
		</Typography>
		{children}
	</section>
);

// The option for no palette override, so the newsletter's own pillar is used.
const NO_PALETTE_OVERRIDE = 'none';

const PaletteOverrideField = ({
	settings,
	onChange,
}: NewsletterLayoutFieldsProps) => (
	<Select
		label="Palette override"
		value={settings.paletteOverride ?? NO_PALETTE_OVERRIDE}
		// None isn't a theme, so it parses to undefined and clears the override.
		onChange={(key) =>
			onChange('paletteOverride', themeEnumSchema.safeParse(key).data)
		}
	>
		<Option id={NO_PALETTE_OVERRIDE}>None</Option>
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
		<FieldGroup title="Body options" />
		<FieldGroup title="Footer options">
			<ContactEmailField {...props} />
		</FieldGroup>
	</>
);
