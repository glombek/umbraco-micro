import { test, expect } from '@playwright/test';
import { FEATURES, HOME, modalEdges, open } from './helpers.js';

test('renames and publishes a page', async ({ page }) => {
	const url = `section/content/workspace/document/edit/${FEATURES}/invariant`;
	const name = () => page.locator('#name-input input').first();
	await open(page, url);
	const original = await name().inputValue();
	const publish = page.getByRole('button', { name: 'Save and publish' }).first();

	try {
		await name().fill(`${original} (phone test)`);
		await expect(publish).toBeInViewport();
		await publish.click();
		await expect(page.getByText('Document published').first()).toBeVisible();

		await open(page, url);
		await expect(name()).toHaveValue(`${original} (phone test)`);
	} finally {
		await open(page, url);
		await name().fill(original);
		await publish.click();
		await expect(page.getByText('Document published').first()).toBeVisible();
	}
});

test('stacks sidebar modals with a strip of each layer showing on the left', async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${HOME}/invariant`);
	await page.locator('umb-block-list-entry').first().click();
	await expect.poll(() => modalEdges(page)).toEqual([12]);

	await page.locator('uui-modal-sidebar').getByText('Blog', { exact: true }).first().click();
	await expect.poll(() => modalEdges(page)).toEqual([12, 22]);

	// The top layer's footer actions are all on screen.
	await expect(page.locator('uui-modal-sidebar').last().getByRole('button', { name: 'Save and publish' })).toBeInViewport();
});
