// Shared by the tools: opens a phone-sized page, signed in to the test site's backoffice.
// Env: MICRO_BASE_URL (default http://localhost:5050), MICRO_USER, MICRO_PASSWORD, W, H, SCALE.
// Each sign-in revokes the user's earlier sessions (including the e2e suite's), so the state is
// kept in tools/.state.json and reused until it stops working.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.MICRO_BASE_URL || 'http://localhost:5050';
const STATE = path.join(__dirname, '.state.json');

async function openPhone() {
	const browser = await chromium.launch();
	const options = {
		viewport: { width: Number(process.env.W || 390), height: Number(process.env.H || 844) },
		deviceScaleFactor: Number(process.env.SCALE || 1),
		isMobile: true,
		hasTouch: true,
		ignoreHTTPSErrors: true,
	};
	if (fs.existsSync(STATE)) options.storageState = STATE;
	const context = await browser.newContext(options);
	const page = await context.newPage();
	page.on('pageerror', (e) => console.log('pageerror:', e.message));
	await page.goto(BASE + '/umbraco', { waitUntil: 'networkidle' });
	if (page.url().includes('login')) {
		await page.locator('input[type=email], input[name=username]').first().fill(process.env.MICRO_USER || 'admin@example.com');
		await page.locator('input[type=password]').first().fill(process.env.MICRO_PASSWORD || 'MicroTest1234!');
		await page.keyboard.press('Enter');
		await page.waitForURL((u) => !u.toString().includes('login'), { timeout: 30000 });
		await page.waitForLoadState('networkidle');
		await context.storageState({ path: STATE });
	}
	const go = async (route) => {
		await page.goto(`${BASE}/umbraco/${route}`, { waitUntil: 'networkidle' });
		await page.waitForTimeout(1200);
	};
	return { browser, context, page, go, BASE };
}

module.exports = { openPhone };
