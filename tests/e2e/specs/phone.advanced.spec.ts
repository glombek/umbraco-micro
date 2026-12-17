import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('Log Viewer search is the phone list, and level chips filter it', async ({ page }) => {
	await open(page, 'section/settings/workspace/logviewer/view/search');
	const view = page.locator('umb-micro-log-search-view');
	await expect(view).toBeVisible();
	await expect(page.locator('umb-log-viewer-search-view')).toHaveCount(0);

	await view.locator('.chip[data-level=Information]').click();
	await expect(view.locator('.chip[data-level=Information]')).toHaveAttribute('aria-pressed', 'true');
	await expect(view.locator('.log').first()).toBeVisible();
	// The list reloads after the filter changes, so wait for it to settle.
	await expect
		.poll(async () =>
			new Set(await view.locator('.log').evaluateAll((els) => els.map((el) => el.getAttribute('data-level')))),
		)
		.toEqual(new Set(['Information']));

	await view.locator('.log .summary').first().click();
	await expect(view.locator('.log .details').first()).toBeVisible();
});

test('Search lists the indexes as cards that open the index', async ({ page }) => {
	await open(page, 'section/settings/workspace/search-root');
	const view = page.locator('umb-micro-search-index-list-view');
	await expect(view.locator('li')).toHaveCount(5);
	await view.getByText('Umb_Content', { exact: true }).click();
	await expect(page).toHaveURL(/search-index\/edit\/Umb_Content/);
});
