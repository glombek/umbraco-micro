import { test, expect } from '@playwright/test';
import { COLLECTION, UMBRACO, open } from './helpers.js';

test('desktop keeps the core header and split layout', async ({ page }) => {
	await open(page, 'section/settings');
	await expect(page.locator('umb-backoffice-header')).toBeVisible();
	await expect(page.locator('umb-micro-tab-bar nav')).toBeHidden();
	await expect(page.locator('umb-micro-section umb-split-panel')).toBeVisible();
});

test('desktop keeps the core Log Viewer and Search tables', async ({ page }) => {
	await open(page, 'section/settings/workspace/logviewer/view/search');
	await expect(page.locator('umb-micro-log-search-view')).toHaveCount(0);
	await expect(page.locator('umb-log-viewer-messages-list')).toBeVisible();

	if (UMBRACO < 19) return; // Search is a dashboard before 19, and Micro leaves it alone.
	await open(page, 'section/settings/workspace/search-root');
	await expect(page.locator('umb-micro-search-index-list-view')).toHaveCount(0);
	await expect(page.locator('umb-search-root-collection-view')).toBeVisible();
});

test('desktop opens a collection on its first configured view', async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${COLLECTION}/invariant/view/collection`);
	await expect(page.locator('umb-table uui-table-head')).toBeVisible();
});

test('desktop tables keep their header row', async ({ page }) => {
	await page.goto('/umbraco/section/settings/workspace/language-root');
	await page.waitForLoadState('networkidle');
	await expect(page.locator('umb-table uui-table-head')).toBeVisible();
});
