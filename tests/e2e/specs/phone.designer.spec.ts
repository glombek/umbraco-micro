import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// The Blocks page's document type: one group with Grid, Single block and Rich text.
const BLOCKS_TYPE = '4d1c6f0e-6a0b-4f2e-9a51-0b7c1a3e5d05';

const propertyNames = (page: import('@playwright/test').Page) =>
	page.locator('umb-content-type-design-editor-property').evaluateAll((els) =>
		els.map((el) => el.shadowRoot?.querySelector('.sortable span')?.textContent?.trim() ?? ''),
	);

test('the document type designer reorders with sort order numbers on a phone', async ({ page }) => {
	await open(page, `section/settings/workspace/document-type/edit/${BLOCKS_TYPE}/view/design`);
	await page.getByRole('button', { name: /Reorder/i }).first().click();

	const fields = page.locator('umb-content-type-design-editor-property [data-mark="input:sort-order"]');
	const inputs = fields.locator('input');
	await expect(inputs).toHaveCount(3);
	const width = page.viewportSize()!.width;
	for (const input of await fields.all()) {
		await expect(input).toBeVisible();
		const box = (await input.boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(width);
		expect(box.height).toBeGreaterThanOrEqual(32);
	}
	// The group's number sits on the same row as its name.
	const group = page.locator('umb-content-type-design-editor-group').first();
	const groupName = (await group.locator('#group-name').boundingBox())!;
	const groupSort = (await group.locator('[slot="header-actions"] [data-mark="input:sort-order"]').boundingBox())!;
	expect(Math.abs(groupSort.y - groupName.y)).toBeLessThan(groupName.height);
	expect(groupSort.x + groupSort.width).toBeLessThanOrEqual(width);
	await page.screenshot({ path: 'test-results/designer-sort.png' });

	await expect.poll(() => propertyNames(page)).toEqual(['Grid', 'Single block', 'Rich text']);
	await inputs.first().fill('5');
	await inputs.first().press('Enter');
	await inputs.first().blur();
	await expect.poll(() => propertyNames(page)).toEqual(['Single block', 'Rich text', 'Grid']);
	// Nothing is saved.
});

test('the designer gives tabs a row of their own and reorders them with sort order numbers', async ({ page }) => {
	await open(page, `section/settings/workspace/document-type/edit/${BLOCKS_TYPE}/view/design`);
	for (const name of ['First', 'Second']) {
		await page.getByRole('button', { name: /Add tab/i }).first().click();
		const field = page.locator('[data-mark="tab:name-input"] input');
		await expect(field).toBeFocused();
		await field.fill(name);
		await field.press('Enter');
		await expect(page.locator(`uui-tab[data-mark="tab:${name}"]`)).toBeVisible();
	}
	await page.getByRole('button', { name: /Reorder/i }).first().click();

	const width = page.viewportSize()!.width;
	const tabs = page.locator('umb-content-type-design-editor').locator('#container-list');
	const actions = page.locator('umb-content-type-design-editor').locator('#header > #actions');
	const tabsBox = (await tabs.boundingBox())!;
	expect(tabsBox.width).toBeGreaterThan(width * 0.8);
	expect((await actions.boundingBox())!.y).toBeGreaterThanOrEqual(tabsBox.y + tabsBox.height - 1);

	const tabNames = () =>
		page.locator('uui-tab[sortable]').evaluateAll((els) => els.map((el) => el.getAttribute('label')));
	await expect.poll(tabNames).toEqual(['First', 'Second']);
	const second = page.locator('uui-tab[data-mark="tab:Second"] [data-mark="tab:sort-input"] input');
	await second.scrollIntoViewIfNeeded();
	await expect(second).toBeVisible();
	await second.fill('-1');
	await second.press('Enter');
	await second.blur();
	await expect.poll(tabNames).toEqual(['Second', 'First']);
	// Nothing is saved.
});
