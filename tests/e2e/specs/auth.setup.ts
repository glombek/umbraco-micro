import { test as setup, expect } from '@playwright/test';

setup('log in', async ({ page }) => {
	await page.goto('/umbraco');
	await page.locator('input[type=email], input[name=username]').first().fill(process.env.MICRO_USER ?? 'admin@example.com');
	await page.locator('input[type=password]').first().fill(process.env.MICRO_PASSWORD ?? 'MicroTest1234!');
	await page.keyboard.press('Enter');
	await page.waitForURL((url) => !url.toString().includes('login'));
	await expect(page.locator('umb-backoffice')).toBeAttached();
	await page.context().storageState({ path: '.auth/state.json' });
});
