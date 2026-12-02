import type {
	NewsletterCategory,
	RenderingOptions,
} from '@newsletters-nx/newsletters-data-client';
import { renderingOptionsSchema } from '@newsletters-nx/newsletters-data-client';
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
			const result = renderingOptionsSchema.shape[key].safeParse(edited[key]);
			if (result.success) {
				return [];
			}
			const message =
				layoutSettingErrorMessages[key] ??
				result.error.issues[0]?.message ??
				'Invalid value';
			return [[key, message]];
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
