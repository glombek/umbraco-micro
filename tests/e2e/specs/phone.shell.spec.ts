import { test, expect } from '@playwright/test';
import { FEATURES, open, section } from './helpers.js';

test('lays the page out at phone width, with the tab bar instead of the header', async ({ page }) => {
	await open(page, 'section/settings');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	await expect(page.locator('umb-backoffice-header')).toBeHidden();
	await expect(page.locator('umb-micro-tab-bar nav')).toBeVisible();
	await expect(section(page).locator('#navigator')).toBeVisible();
});

test('opens an item full width, and back returns to the navigator with a rail to the editor', async ({ page }) => {
	await open(page, 'section/settings');
	await section(page).getByText('Document Types', { exact: true }).first().click();
	await expect(page).toHaveURL(/workspace\/document-type-root/);
	await expect(section(page).locator('#editor')).toBeVisible();
	await expect(section(page).locator('#navigator')).toBeHidden();

	await section(page).locator('#back').click();
	await expect(section(page).locator('#navigator')).toBeVisible();
	await expect(page).toHaveURL(/workspace\/document-type-root/); // the editor stays open behind

	await section(page).locator('#rail').click();
	await expect(section(page).locator('#editor')).toBeVisible();
});

test('tapping the item that is already open shows it again', async ({ page }) => {
	await open(page, 'section/settings');
	await section(page).getByText('Data Types', { exact: true }).first().click();
	await expect(page).toHaveURL(/workspace\/data-type-root/);
	await section(page).locator('#back').click();
	await section(page).getByText('Data Types', { exact: true }).first().click();
	await expect(section(page).locator('#editor')).toBeVisible();
});

test('back reaches the Media tree although the section root redirects to its collection', async ({ page }) => {
	await open(page, 'section/media');
	await expect(page).toHaveURL(/section\/media\/collection/);
	await section(page).locator('#back').click();
	await expect(section(page).locator('#navigator')).toBeVisible();
	await expect(section(page).getByText('Sample Images', { exact: true }).first()).toBeVisible();
});

test('More lists every section and switches to it', async ({ page }) => {
	await open(page, 'section/content');
	const more = page.locator('umb-micro-tab-bar button.tab').last();
	// An ellipsis, sized like the section icons, rather than a glyph that reads as a package.
	await expect(more.locator('uui-symbol-more')).toBeVisible();
	const moreIcon = await more.locator('uui-symbol-more').boundingBox();
	const tabIcon = await page.locator('umb-micro-tab-bar button.tab uui-icon').first().boundingBox();
	expect(Math.round(moreIcon!.height)).toBe(Math.round(tabIcon!.height));
	await more.click();
	const sheet = page.locator('umb-micro-tab-bar #sheet');
	await expect(sheet).toBeVisible();
	await sheet.getByRole('button', { name: 'Settings', exact: true }).click();
	await expect(page).toHaveURL(/section\/settings/);
	await expect(sheet).toBeHidden();
});

test("global search's types are one row that scrolls", async ({ page }) => {
	await open(page, 'section/content');
	await page.locator('umb-micro-tab-bar button.tab').last().click();
	await page.locator('umb-micro-tab-bar #sheet umb-search-header-app uui-button').click();
	const types = page.locator('umb-search-modal .search-provider');
	await expect(types.first()).toBeVisible();
	const tops = await types.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
	expect(tops.length).toBeGreaterThan(3);
	expect(new Set(tops).size).toBe(1);
	// The sheet spans the screen, so the first type isn't clipped at the left edge.
	expect((await types.first().boundingBox())!.x).toBeGreaterThanOrEqual(8);
});

test('can be added to the home screen as an app', async ({ page }) => {
	await open(page, 'section/content');
	const href = await page.locator('link[rel="manifest"]').getAttribute('href');
	const manifest = await (await page.request.get(href!)).json();
	expect(manifest.display).toBe('standalone');
	expect(manifest.start_url).toBe('/umbraco/');
	const cdp = await page.context().newCDPSession(page);
	expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
});

test('home screen icons fill the square the phone crops; the others are circles', async ({ page }) => {
	await open(page, 'section/content');
	const cornerAlpha = (src: string) =>
		page.evaluate(async (src) => {
			const img = new Image();
			img.src = src;
			await img.decode();
			const canvas = new OffscreenCanvas(img.width, img.height);
			const context = canvas.getContext('2d')!;
			context.drawImage(img, 0, 0);
			return context.getImageData(1, 1, 1, 1).data[3];
		}, src);
	const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
	expect(await cornerAlpha(touch!)).toBe(255);
	const base = touch!.replace(/[^/]*$/, '');
	expect(await cornerAlpha(base + 'icon-maskable-512.png')).toBe(255);
	expect(await cornerAlpha(base + 'icon-512.png')).toBe(0);
});

test('sections pinned in More get tabs, and stay pinned', async ({ page }) => {
	await open(page, 'section/content');
	await page.evaluate(() => localStorage.removeItem('umbraco-micro:pinned-sections'));
	const tabs = page.locator('umb-micro-tab-bar nav .tab');
	await page.locator('umb-micro-tab-bar').getByText('More').click();
	// The first three sections have tabs; pin the fourth (Settings on 18 and 19, Packages on 17).
	const pin = page.getByRole('button', { name: /^Pin .* to the tab bar$/ });
	const fourth = (await pin.first().getAttribute('aria-label'))!.replace(/^Pin (.*) to the tab bar$/, '$1');
	await pin.first().click();
	await expect(tabs).toHaveCount(5);
	await expect(tabs.nth(3)).toContainText(fourth);
	// Four pins is the most; the rest can't be pinned until one is unpinned.
	await expect(pin.first()).toBeDisabled();
	await page.getByRole('button', { name: 'Unpin Media from the tab bar' }).click();
	await expect(pin.first()).toBeEnabled();

	await page.reload();
	await page.waitForLoadState('networkidle');
	await expect(tabs).toHaveCount(4);
	await expect(tabs.nth(1)).not.toContainText('Media');
	await page.evaluate(() => localStorage.removeItem('umbraco-micro:pinned-sections'));
});

test('a workspace with nothing in its footer leaves no band above the tab bar', async ({ page }) => {
	await open(page, 'section/settings/workspace/document-type-root');
	const footer = page.locator('umb-workspace-footer');
	await expect(footer).toHaveAttribute('micro-empty', '');
	await expect(footer).toBeHidden();

	// A document's footer, with its buttons, stays.
	await open(page, `section/content/workspace/document/edit/${FEATURES}/invariant`);
	await expect(page.getByRole('button', { name: 'Save and publish' }).first()).toBeInViewport();
});

test('the tab bar shows the current section with a pill behind its icon, icons over labels', async ({ page }) => {
	await open(page, 'section/content');
	const bar = page.locator('umb-micro-tab-bar nav');
	const tabs = bar.locator('button.tab');
	await expect(tabs.first()).toBeVisible();
	const barBox = (await bar.boundingBox())!;
	const pillBackground = (i: number) =>
		tabs.nth(i).locator('.pill').evaluate((el) => getComputedStyle(el).backgroundColor);
	// Content is current; the others have no pill.
	expect(await pillBackground(0)).not.toBe('rgba(0, 0, 0, 0)');
	expect(await pillBackground(1)).toBe('rgba(0, 0, 0, 0)');
	for (const tab of await tabs.all()) {
		const box = (await tab.boundingBox())!;
		expect(box.width).toBeGreaterThanOrEqual(44);
		expect(box.height).toBeGreaterThanOrEqual(44);
		const pill = (await tab.locator('.pill').boundingBox())!;
		const label = (await tab.locator('span').boundingBox())!;
		// The icon sits near the top of the bar, its label just under it, with room left below.
		expect(pill.y - barBox.y).toBeLessThanOrEqual(8);
		expect(label.y).toBeGreaterThanOrEqual(pill.y + pill.height);
		expect(label.y - (pill.y + pill.height)).toBeLessThanOrEqual(4);
		expect(barBox.y + barBox.height - (label.y + label.height)).toBeGreaterThanOrEqual(2);
	}
});

test('the timed-out sign-in screen is centred', async ({ page }) => {
	await open(page, 'section/content');
	// Time the page out. That forgets the session in this page only; the server's sign-in stays valid.
	await section(page).evaluate(async (host: any) => {
		const { UMB_AUTH_CONTEXT } = await import('@umbraco-cms/backoffice/auth' as any);
		(await host.getContext(UMB_AUTH_CONTEXT)).timeOut();
	});
	const content = page.locator('umb-auth-view #content');
	await expect(content).toBeVisible();
	const box = (await content.boundingBox())!;
	expect(Math.abs(box.x - (390 - box.x - box.width))).toBeLessThanOrEqual(2);
});
