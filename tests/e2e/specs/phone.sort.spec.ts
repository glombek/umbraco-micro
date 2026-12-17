import { test, expect } from '@playwright/test';
import { open, section } from './helpers.js';

/** Opens Sort children for Home, from its … actions in the navigator. */
async function openSortChildren(page: import('@playwright/test').Page) {
	await open(page, 'section/content');
	await section(page).getByRole('button', { name: /^View actions for '?Home'?$/ }).first().click();
	await page.locator('umb-entity-action-list').filter({ visible: true }).getByText('Sort children').click();
	const dialog = page.locator('uui-modal-sidebar').filter({ hasText: 'Sort children' }).last();
	await expect(dialog.locator('uui-table-row').first()).toBeVisible();
	return dialog;
}

const names = (dialog: import('@playwright/test').Locator) =>
	dialog.locator('uui-table-row').evaluateAll((rows) =>
		rows.map((row) => row.querySelector('uui-table-cell[data-label]')?.textContent?.trim() ?? ''),
	);

test('sort children moves items with up and down buttons, and saves the order', async ({ page }) => {
	let dialog = await openSortChildren(page);
	const original = await names(dialog);
	expect(original.length).toBeGreaterThan(2);
	// The rows fit the screen.
	await page.waitForTimeout(1000);
	await page.screenshot({ path: 'test-results/sort-children.png' });
	const row = (await dialog.locator('uui-table-row').first().boundingBox())!;
	expect(row.x + row.width).toBeLessThanOrEqual(390);

	await dialog.getByRole('button', { name: `Move ${original[0]} down` }).click();
	const moved = [original[1], original[0], ...original.slice(2)];
	await expect.poll(() => names(dialog)).toEqual(moved);
	await expect(dialog.getByRole('button', { name: `Move ${original[1]} up` })).toBeDisabled();

	const saved = page.waitForResponse((r) => r.request().method() === 'PUT' && /\/sort$/.test(new URL(r.url()).pathname));
	await dialog.getByRole('button', { name: 'Sort', exact: true }).click();
	expect((await saved).ok()).toBe(true);

	try {
		dialog = await openSortChildren(page);
		await expect.poll(() => names(dialog)).toEqual(moved);
	} finally {
		// Put it back.
		await dialog.getByRole('button', { name: `Move ${original[0]} up` }).click();
		await expect.poll(() => names(dialog)).toEqual(original);
		const restored = page.waitForResponse((r) => r.request().method() === 'PUT' && /\/sort$/.test(new URL(r.url()).pathname));
		await dialog.getByRole('button', { name: 'Sort', exact: true }).click();
		expect((await restored).ok()).toBe(true);
	}
});
