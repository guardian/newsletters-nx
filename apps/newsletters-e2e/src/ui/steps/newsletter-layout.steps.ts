import { newsletterCategoriesSchema } from '@newsletters-nx/newsletters-data-client';
import { expect } from '@playwright/test';
import { createFixtureNewsletter } from '@newsletters-internal/e2e/helpers/test-fixtures';
import type { NamedNewsletterRef } from './fixtures';
import { Given, Then, When } from './fixtures';

const launched = (ref: NamedNewsletterRef | undefined) => {
	if (ref?.kind !== 'launched') {
		throw new Error('No layout newsletter');
	}
	return ref;
};
Given('the layout sample renderer is available', async ({ page }) => {
	await page.route('**/api/rendering-templates/preview', (route) =>
		route.fulfill({
			json: {
				ok: true,
				data: { html: '<h1>Sample edition</h1>', warnings: [] },
			},
		}),
	);
});
Given(
	'a layout newsletter of category {string}',
	async ({ request, namedNewsletters }, category: string) => {
		const ref = await createFixtureNewsletter(request, {
			category: newsletterCategoriesSchema.parse(category),
		});
		namedNewsletters.refsByName['layout'] = { kind: 'launched', ...ref };
	},
);
Given('layout editing is allowed', async ({ page }) => {
	await page.route('**/api/user/permissions', (route) =>
		route.fulfill({ json: { ok: true, data: { editEverything: true } } }),
	);
});
When(
	'the editor opens its layout {word}',
	async ({ page, namedNewsletters }, destination: string) => {
		const ref = launched(namedNewsletters.refsByName['layout']);
		await page.goto(
			`/newsletters/${ref.identityName}/${destination === 'preview' ? 'layout' : 'details'}`,
		);
	},
);
When('the editor reloads the layout preview', async ({ page }) => {
	await page.reload();
});
Then('the saved layout preview and both tabs are shown', async ({ page }) => {
	await expect(page.getByRole('tab', { name: 'Layout' })).toHaveAttribute(
		'aria-selected',
		'true',
	);
	await expect(page.getByRole('tab', { name: 'Details' })).toBeVisible();
	await expect(
		page
			.getByTitle('preview', { exact: true })
			.contentFrame()
			.getByRole('heading', { name: 'Sample edition' }),
	).toBeVisible();
});
Then('the Edit layout action is shown', async ({ page }) => {
	await expect(
		page.getByRole('link', { name: 'Edit layout', exact: true }),
	).toBeVisible();
});
Then('no Layout tab is offered', async ({ page }) => {
	await expect(page.getByRole('tab', { name: 'Details' })).toBeVisible();
	await expect(page.getByRole('tab', { name: 'Layout' })).toHaveCount(0);
});
Then(
	'the editor is returned to its layout details',
	async ({ page, namedNewsletters }) => {
		const ref = launched(namedNewsletters.refsByName['layout']);
		await expect(page).toHaveURL(
			new RegExp(`/newsletters/${ref.identityName}/details$`),
		);
	},
);
