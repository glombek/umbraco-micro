import { test, expect, type Page } from '@playwright/test';
import { open } from './helpers.js';

/** Makes Chromium answer the feature check Micro uses to spot Safari on iOS. */
async function pretendIos(page: Page) {
	await page.addInitScript(() => {
		const supports = CSS.supports.bind(CSS);
		CSS.supports = ((a: string, b?: string) =>
			a === '-webkit-touch-callout' ? true : b === undefined ? supports(a) : supports(a, b)) as typeof CSS.supports;
	});
}

const viewport = (page: Page) => page.locator('meta[name="viewport"]');

test('on iOS the backoffice stops Safari zooming into text fields', async ({ page }) => {
	await pretendIos(page);
	await open(page, 'section/content');
	await expect(viewport(page)).toHaveAttribute('content', /maximum-scale=1/);
});

test('other browsers keep pinch zoom', async ({ page }) => {
	await open(page, 'section/content');
	await expect(viewport(page)).not.toHaveAttribute('content', /maximum-scale/);
});

test.describe('signed out', () => {
	test.use({ storageState: { cookies: [], origins: [] } });

	test('on iOS the login screen stops Safari zooming into text fields', async ({ page }) => {
		await pretendIos(page);
		await page.goto('/umbraco/login');
		await expect(page.locator('input[type=password]').first()).toBeVisible();
		await expect(viewport(page)).toHaveAttribute('content', /maximum-scale=1/);
	});
});
