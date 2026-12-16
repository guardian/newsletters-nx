import type { NewsletterData } from '@newsletters-nx/newsletters-data-client';
import { newsletterCategoriesSchema } from '@newsletters-nx/newsletters-data-client';
import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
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

const previewFrame = (page: Page) =>
	page.getByTitle('preview', { exact: true }).contentFrame();

const previewErrorMessage = 'Could not load the email preview.';

Given('the layout sample renderer is available', async ({ page }) => {
	await page.route('**/api/rendering-templates/preview', (route) => {
		// Echo an option back, so tests can tell the preview has the latest ones.
		const newsletter = route.request().postDataJSON() as
			| Partial<NewsletterData>
			| undefined;
		const bulletListStyle =
			newsletter?.renderingOptions?.bulletListStyle ?? 'default';
		const readMore = (newsletter?.renderingOptions?.readMoreSections ?? [])
			.map((section) => section.subheading)
			.join(', ');
		return route.fulfill({
			json: {
				ok: true,
				data: {
					html: `<h1>Sample edition</h1><p>Bullet list style: ${bulletListStyle}</p><p>Read more: ${readMore}</p>`,
					warnings: [],
				},
			},
		});
	});
});
Given('the layout renderer fails to respond', async ({ page }) => {
	// Registered after the background's route, so it takes precedence.
	await page.route('**/api/rendering-templates/preview', (route) =>
		route.fulfill({
			status: 500,
			json: { ok: false, message: 'Failed to fetch from email rendering' },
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
		previewFrame(page).getByRole('heading', { name: 'Sample edition' }),
	).toBeVisible();
});
Then('the email preview is shown', async ({ page }) => {
	await expect(
		previewFrame(page).getByRole('heading', { name: 'Sample edition' }),
	).toBeVisible();
});
Then('no email preview is shown', async ({ page }) => {
	await expect(page.getByTitle('preview', { exact: true })).toHaveCount(0);
});
Then('no preview error is shown', async ({ page }) => {
	await expect(page.getByText(previewErrorMessage)).toHaveCount(0);
});
Then('the preview error and a retry option are shown', async ({ page }) => {
	const preview = page.getByRole('region', { name: 'Email preview' });
	await expect(preview.getByText(previewErrorMessage)).toBeVisible();
	await expect(preview.getByRole('button', { name: /retry/i })).toBeVisible();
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
			previewFrame(page).getByRole('heading', { name: 'Sample edition' }),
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

/**
 * Stand selects render a button with the accessible name "<selected option>
 * <label>", so the label can only be matched as part of the name.
 */
const layoutSelect = (scope: Page | Locator, label: string) =>
	scope.getByRole('button', { name: label });

When(
	'the editor chooses {string} for the {string}',
	async ({ page }, option: string, label: string) => {
		await layoutSelect(page, label).click();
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
Then(
	'the {string} is {string}',
	async ({ page }, label: string, option: string) => {
		await expect(layoutSelect(page, label)).toContainText(option);
	},
);
Then('{string} is ticked', async ({ page }, label: string) => {
	await expect(page.getByLabel(label, { exact: true })).toBeChecked();
});
Then(
	'the preview shows the {string} bullet list style',
	async ({ page }, style: string) => {
		await expect(previewFrame(page).locator('body')).toContainText(
			`Bullet list style: ${style}`,
		);
	},
);

const subheadings = (page: Page, sections: string) =>
	page.getByRole('group', { name: sections, exact: true });

When(
	'the editor adds the subheading {string} to {string}',
	async ({ page }, subheading: string, sections: string) => {
		const group = subheadings(page, sections);
		await group.getByRole('button', { name: 'Add new item' }).click();
		await group.getByRole('textbox').last().fill(subheading);
	},
);
When(
	'the editor adds an empty subheading to {string}',
	async ({ page }, sections: string) => {
		await subheadings(page, sections)
			.getByRole('button', { name: 'Add new item' })
			.click();
	},
);
When(
	'the editor removes subheading {int} from {string}',
	async ({ page }, n: number, sections: string) => {
		await page
			.getByRole('button', { name: `Remove ${sections} item ${n}` })
			.click();
	},
);
Then('the empty subheading error is shown', async ({ page }) => {
	await expect(page.getByText('Subheadings can’t be empty')).toBeVisible();
});
Then(
	'{string} has the subheading {string}',
	async ({ page }, sections: string, subheading: string) => {
		await expect(
			subheadings(page, sections).getByRole('textbox', {
				name: `${sections} item 1`,
			}),
		).toHaveValue(subheading);
	},
);
Then('{string} has no subheadings', async ({ page }, sections: string) => {
	await expect(subheadings(page, sections)).toContainText('No items');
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

const sectionCard = (page: Page, sections: string, n: number) =>
	page
		.getByRole('group', { name: sections, exact: true })
		.getByRole('listitem')
		.nth(n - 1);
When(
	'the editor adds an item to {string} with:',
	async ({ page }, sections: string, table: DataTable) => {
		const group = page.getByRole('group', { name: sections, exact: true });
		await group.getByRole('button', { name: 'Add new item' }).click();
		const card = sectionCard(
			page,
			sections,
			await group.getByRole('listitem').count(),
		);
		for (const [field, value] of table.raw()) {
			await card.getByRole('textbox', { name: field, exact: true }).fill(value);
		}
	},
);
When(
	'the editor enters {string} as the {string} of {string} item {int}',
	async (
		{ page },
		value: string,
		field: string,
		sections: string,
		n: number,
	) => {
		await sectionCard(page, sections, n)
			.getByRole('textbox', { name: field, exact: true })
			.fill(value);
	},
);
When(
	'the editor chooses {string} as the {string} of {string} item {int}',
	async (
		{ page },
		option: string,
		field: string,
		sections: string,
		n: number,
	) => {
		await layoutSelect(sectionCard(page, sections, n), field).click();
		await page.getByRole('option', { name: option, exact: true }).click();
	},
);
Then('the onward path error is shown', async ({ page }) => {
	await expect(
		page.getByText('Enter only the path, starting with a slash', {
			exact: false,
		}),
	).toBeVisible();
});
Then(
	'the preview shows the "Read more" section {string}',
	async ({ page }, subheading: string) => {
		await expect(previewFrame(page).locator('body')).toContainText(
			`Read more: ${subheading}`,
		);
	},
);
Then(
	'the {string} of {string} item {int} is {string}',
	async (
		{ page },
		field: string,
		sections: string,
		n: number,
		value: string,
	) => {
		await expect(
			sectionCard(page, sections, n).getByRole('textbox', {
				name: field,
				exact: true,
			}),
		).toHaveValue(value);
	},
);
Then(
	'{string} is chosen as the {string} of {string} item {int}',
	async (
		{ page },
		option: string,
		field: string,
		sections: string,
		n: number,
	) => {
		await expect(
			sectionCard(page, sections, n).getByRole('button', {
				name: new RegExp(`${field}$`),
			}),
		).toContainText(option);
	},
);
