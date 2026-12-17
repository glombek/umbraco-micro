import type { Page } from '@playwright/test';

/** Opens a backoffice path (relative to /umbraco/) and waits for the backoffice to settle. */
export async function open(page: Page, path: string) {
	await page.goto(`/umbraco/${path}`);
	await page.waitForLoadState('networkidle');
}

/** The Micro section element; Playwright's CSS locators pierce open shadow roots. */
export const section = (page: Page) => page.locator('umb-micro-section');

/** Left edge (x) of each open sidebar modal's dialog, bottom layer first. */
export function modalEdges(page: Page) {
	return page.evaluate(() => {
		const find = (sel: string, root: ParentNode = document): Element | null => {
			const hit = root.querySelector(sel);
			if (hit) return hit;
			for (const el of root.querySelectorAll('*')) {
				if (el.shadowRoot) {
					const found = find(sel, el.shadowRoot);
					if (found) return found;
				}
			}
			return null;
		};
		const container = find('uui-modal-container');
		return Array.from(container?.children ?? [])
			.filter((el) => el.localName === 'uui-modal-sidebar')
			.map((el) => Math.round(el.shadowRoot!.querySelector('dialog')!.getBoundingClientRect().x));
	});
}

/** Clean starter kit content used by the tests. */
export const HOME = 'dcf18a51-6919-4cf8-89d1-36b94ce4d963';
export const FEATURES = 'a2807f32-ecd8-4110-9167-7dafeecd15c9';

/** The Umbraco major version of the site under test (MICRO_UMBRACO, default 19). */
export const UMBRACO = Number(process.env.MICRO_UMBRACO ?? 19);
