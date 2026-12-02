import { css } from '@emotion/react';
import { semanticColors, semanticSpacing } from '@guardian/stand';
import { Typography } from '@guardian/stand/Typography';
import type { FC, ReactNode } from 'react';
import type {
	LayoutSettingKey,
	LayoutSettings,
} from '../lib/newsletter-layout';

export type ChangeLayoutSetting = <K extends LayoutSettingKey>(
	key: K,
	value: LayoutSettings[K],
) => void;

export interface NewsletterLayoutFieldsProps {
	settings: LayoutSettings;
	onChange: ChangeLayoutSetting;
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

/**
 * The groups of layout options, in the order of the design. The fields in
 * each group are added separately and use `settings` and `onChange`.
 */
export const NewsletterLayoutFields: FC<NewsletterLayoutFieldsProps> = () => (
	<>
		<FieldGroup title="Overall theme" />
		<FieldGroup title="Hero options" />
		<FieldGroup title="Body options" />
		<FieldGroup title="Footer options" />
	</>
);
