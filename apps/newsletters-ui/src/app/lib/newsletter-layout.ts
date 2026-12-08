import type {
	NewsletterCategory,
	RenderingOptions,
} from '@newsletters-nx/newsletters-data-client';
import {
	dataCollectionRenderingOptionsSchema,
	renderingOptionsSchema,
} from '@newsletters-nx/newsletters-data-client';
import { z } from 'zod';
import { isFeatureSwitchEnabled } from '../featureSwitches';

export const hasNewsletterLayout = (category: NewsletterCategory) =>
	category === 'article-based' || category === 'article-based-legacy';

export const newsletterLayoutPath = (
	identityName: string,
	page: 'details' | 'layout' | 'edit',
) =>
	`/newsletters/${encodeURIComponent(identityName)}/${page === 'edit' ? 'layout/edit' : page}`;

export const isLayoutEditorEnabled = () =>
	isFeatureSwitchEnabled('switch-layout-editor');

// Where Edit layout goes: the Stand page when it is switched on, otherwise the
// existing rendering options page.
export const editLayoutHref = (identityName: string) =>
	isLayoutEditorEnabled()
		? newsletterLayoutPath(identityName, 'edit')
		: `/launched/rendering-options/${encodeURIComponent(identityName)}`;

/**
 * The rendering options the Edit layout page manages. Anything else (banners,
 * `displayNewsletterName`, subheading banners) is never changed by the page.
 */
export const layoutSettingKeys = [
	'displayDate',
	'displayStandfirst',
	'displayImageCaptions',
	'contactEmail',
	'includeBreakingNews',
	'darkHeadlineBackground',
	'bulletListStyle',
	'paletteOverride',
	'linkListSubheading',
	'questionBlockSubheading',
	'podcastSubheading',
	'darkThemeSubheading',
	'readMoreSections',
	'automatedFrontSections',
] as const satisfies ReadonlyArray<keyof RenderingOptions>;

export type LayoutSettingKey = (typeof layoutSettingKeys)[number];
export type LayoutSettings = Pick<RenderingOptions, LayoutSettingKey>;

/** The lists of subheadings that mark special sections in the email. */
export const subheadingSettingKeys = [
	'linkListSubheading',
	'questionBlockSubheading',
	'podcastSubheading',
	'darkThemeSubheading',
] as const satisfies readonly LayoutSettingKey[];

export type SubheadingSettingKey = (typeof subheadingSettingKeys)[number];

// The data-collection versions require `onwardPath` (and drop the old `url`)
// and only offer the layout functions email-rendering supports.
const dataCollectionShape = dataCollectionRenderingOptionsSchema.shape;
const readMoreShape =
	dataCollectionShape.readMoreSections.unwrap().element.shape;
const automatedFrontShape =
	dataCollectionShape.automatedFrontSections.unwrap().element.shape;

/** A "Read more" section, with the field labels the page shows. */
export const readMoreItemSchema = z.object({
	subheading: readMoreShape.subheading.describe('Subheading'),
	wording: readMoreShape.wording.describe('Wording'),
	onwardPath: readMoreShape.onwardPath.describe('Onward path'),
	isDarkTheme: readMoreShape.isDarkTheme.describe('Use dark theme for section'),
});

/** An Automated Fronts section, with the field labels the page shows. */
export const automatedFrontItemSchema = z.object({
	subheading: automatedFrontShape.subheading.describe('Subheading'),
	insertPosition:
		automatedFrontShape.insertPosition.describe('Insert position'),
	frontPath: automatedFrontShape.frontPath.describe('Front path'),
	sectionName: automatedFrontShape.sectionName.describe('Section name'),
	maxArticles: automatedFrontShape.maxArticles.describe('Max articles'),
	partBuilderFunction:
		automatedFrontShape.partBuilderFunction.describe('Layout function'),
});

type LayoutFunction = z.infer<
	typeof automatedFrontItemSchema
>['partBuilderFunction'];

/** What each email-rendering layout function shows, for the select. */
export const layoutFunctionLabels: Record<LayoutFunction, string> = {
	buildLinkListPart: 'Link list',
	buildListPartWithTrailText: 'List with trail text',
	buildListPartWithKeyword: 'List with keyword',
	buildNumberedListPartWithKeyword: 'Numbered list with keyword',
	buildNumberedListPart: 'Numbered list',
	buildNumberedListPartWithContributors: 'Numbered list with contributors',
};

// The required rendering options, for newsletters that have never saved any.
const defaultRenderingOptions = {
	displayDate: false,
	displayStandfirst: false,
	displayImageCaptions: false,
} satisfies Partial<RenderingOptions>;

export const initialLayoutSettings = (
	renderingOptions: RenderingOptions | undefined,
): LayoutSettings => ({ ...defaultRenderingOptions, ...renderingOptions });

const sameValue = (a: unknown, b: unknown) =>
	JSON.stringify(a) === JSON.stringify(b);

export const changedLayoutSettingKeys = (
	initial: LayoutSettings,
	edited: LayoutSettings,
) => layoutSettingKeys.filter((key) => !sameValue(initial[key], edited[key]));

export type LayoutSettingErrors = Partial<Record<LayoutSettingKey, string>>;

// Clearer than the schema's own messages, where they need to be.
const layoutSettingErrorMessages: LayoutSettingErrors = {
	contactEmail: 'Enter a valid email address, like newsletters@theguardian.com',
};

export const emptySubheadingMessage =
	'Subheadings can’t be empty. Fill them in or remove them.';

// Checks the schema doesn't make. An empty subheading would never match one
// in the email, so it can't be saved.
const extraLayoutSettingChecks: Partial<
	Record<LayoutSettingKey, (settings: LayoutSettings) => string | undefined>
> = Object.fromEntries(
	subheadingSettingKeys.map((key) => [
		key,
		(settings: LayoutSettings) =>
			settings[key]?.some((subheading) => !subheading.trim())
				? emptySubheadingMessage
				: undefined,
	]),
);

// The schema each setting is checked against. Sections are checked as the
// page edits them, so a "Read more" section needs an onward path.
const layoutSettingSchemas = {
	...renderingOptionsSchema.shape,
	readMoreSections: z.array(readMoreItemSchema).optional(),
	automatedFrontSections: z.array(automatedFrontItemSchema).optional(),
} satisfies Record<LayoutSettingKey, z.ZodType>;

const layoutSettingError = (key: LayoutSettingKey, edited: LayoutSettings) => {
	const result = layoutSettingSchemas[key].safeParse(edited[key]);
	if (!result.success) {
		// One message per setting is enough: section items show their own field
		// errors inline, and the other settings can only fail in one way.
		return (
			layoutSettingErrorMessages[key] ??
			result.error.issues[0]?.message ??
			'Invalid value'
		);
	}
	return extraLayoutSettingChecks[key]?.(edited);
};

/**
 * Errors in the settings changed on the page. Only changed settings are
 * saved, so unchanged ones are not checked and can't block a save.
 */
export const layoutSettingErrors = (
	initial: LayoutSettings,
	edited: LayoutSettings,
): LayoutSettingErrors =>
	Object.fromEntries(
		changedLayoutSettingKeys(initial, edited).flatMap((key) => {
			const message = layoutSettingError(key, edited);
			return message ? [[key, message]] : [];
		}),
	);

/**
 * Saving replaces the whole rendering options object, so apply only the
 * settings changed on the page to the latest saved options. Banners, other
 * hidden fields and anything saved elsewhere since the page opened are kept.
 */
export const mergeLayoutSettings = (
	latest: RenderingOptions | undefined,
	initial: LayoutSettings,
	edited: LayoutSettings,
): RenderingOptions => ({
	...defaultRenderingOptions,
	...latest,
	...Object.fromEntries(
		changedLayoutSettingKeys(initial, edited).map((key) => [key, edited[key]]),
	),
});
