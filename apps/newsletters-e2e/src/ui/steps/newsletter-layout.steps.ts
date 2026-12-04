import { newsletterCategoriesSchema } from '@newsletters-nx/newsletters-data-client';
import type { Page } from '@playwright/test';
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
const layoutPages: Record<string, string> = {
	preview: 'layout',
	editor: 'layout/edit',
};
const allowLayoutEditing =
	(editEverything: boolean) =>
	async ({ page }: { page: Page }) => {
		await page.route('**/api/user/permissions', (route) =>
			route.fulfill({ json: { ok: true, data: { editEverything } } }),
		);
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
Given('the Stand layout editor is switched on', async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.setItem('switch-layout-editor', 'true');
	});
});
Given('layout editing is allowed', allowLayoutEditing(true));
Given('layout editing is not allowed', allowLayoutEditing(false));
When(
	'the editor opens their layout {word}',
	async ({ page, namedNewsletters }, destination: string) => {
		const ref = launched(namedNewsletters.refsByName['layout']);
		await page.goto(
			`/newsletters/${ref.identityName}/${layoutPages[destination] ?? 'details'}`,
		);
	},
);
When('the editor reloads the layout preview', async ({ page }) => {
	await page.reload();
});
When('the editor chooses Edit layout', async ({ page }) => {
	await page.getByRole('link', { name: 'Edit layout', exact: true }).click();
});
When('the editor cancels the newsletter layout changes', async ({ page }) => {
	await page.getByRole('button', { name: 'Cancel', exact: true }).click();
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
Then('the Edit layout action is not shown', async ({ page }) => {
	await expect(
		page.getByRole('link', { name: 'Edit layout', exact: true }),
	).toHaveCount(0);
});
Then(
	'the Edit newsletter layout page is shown with a preview',
	async ({ page, namedNewsletters }) => {
		const ref = launched(namedNewsletters.refsByName['layout']);
		await expect(page).toHaveURL(
			new RegExp(`/newsletters/${ref.identityName}/layout/edit$`),
		);
		await expect(
			page.getByRole('heading', { name: 'Edit newsletter layout' }),
		).toBeVisible();
		await expect(
			page.getByRole('group', { name: 'Layout options' }),
		).toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Save layout' }),
		).toBeDisabled();
		await expect(
			page
				.getByTitle('preview', { exact: true })
				.contentFrame()
				.getByRole('heading', { name: 'Sample edition' }),
		).toBeVisible();
		await expect(page.getByRole('tab', { name: 'Layout' })).toHaveCount(0);
	},
);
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

/** Stand selects render a button named "<selected option> <label>". */
const paletteOverride = (page: Page) =>
	page.getByRole('button', { name: /Palette override$/ });

When(
	'the editor chooses the {string} palette override',
	async ({ page }, option: string) => {
		await paletteOverride(page).click();
		await page.getByRole('option', { name: option, exact: true }).click();
	},
);
When('the editor turns on {string}', async ({ page }, label: string) => {
	// Stand hides the native input under its own indicator, so click the label.
	await page.getByText(label, { exact: true }).click();
});
When('the editor saves the newsletter layout', async ({ page }) => {
	await page.getByRole('button', { name: 'Save layout', exact: true }).click();
});
Then('the palette override is {string}', async ({ page }, option: string) => {
	await expect(paletteOverride(page)).toContainText(option);
});
Then('{string} is ticked', async ({ page }, label: string) => {
	await expect(page.getByLabel(label, { exact: true })).toBeChecked();
});

const customFooterEmail = (page: Page) =>
	page.getByLabel('Custom footer email', { exact: true });

When(
	'the editor enters {string} as the custom footer email',
	async ({ page }, email: string) => {
		await customFooterEmail(page).fill(email);
	},
);
Then('the custom footer email error is shown', async ({ page }) => {
	await expect(
		page.getByText(
			'Enter a valid email address, like newsletters@theguardian.com',
		),
	).toBeVisible();
});
Then('the custom footer email is {string}', async ({ page }, email: string) => {
	await expect(customFooterEmail(page)).toHaveValue(email);
});
// The preview column is the one holding the email preview.
const layoutColumns = (page: Page) => [
	page.getByRole('group', { name: 'Layout options' }),
	page.getByRole('region', { name: 'Email preview' }).locator('..'),
];
Then(
	'the layout options and the preview each fit on the screen',
	async ({ page }) => {
		await expect(
			page.getByRole('heading', { name: 'Edit newsletter layout' }),
		).toBeVisible();
		const viewportHeight = page.viewportSize()?.height ?? 0;
		for (const column of layoutColumns(page)) {
			const box = await column.boundingBox();
			expect(box).not.toBeNull();
			expect(
				Math.round((box?.y ?? 0) + (box?.height ?? 0)),
			).toBeLessThanOrEqual(viewportHeight);
		}
		// So Save and Cancel stay in view while either column is scrolled.
		await expect(
			page.getByRole('button', { name: 'Save layout' }),
		).toBeInViewport();
	},
);
