// Retakes the README's screenshots (docs/screenshots) at 2x on the Umbraco 19 test site.
//   node tools/screenshots.cjs [name ...]      e.g. node tools/screenshots.cjs 3-editor
// 4-modals isn't scripted: open Home, tap the Blog Articles block, then the Blog page in it.
process.env.SCALE = process.env.SCALE || '2';
const path = require('path');
const { openPhone } = require('./login.cjs');

(async () => {
	const out = path.join(__dirname, '..', 'docs', 'screenshots');
	const only = process.argv.slice(2);
	const want = (n) => !only.length || only.includes(n);
	const { browser, page: p, go } = await openPhone();
	const shot = async (n) => {
		await p.waitForTimeout(1200);
		await p.screenshot({ path: path.join(out, `${n}.png`) });
		console.log('shot', n, p.url());
	};
	if (want('1-navigator')) { await go('section/settings'); await shot('1-navigator'); }
	if (want('2-more')) { await go('section/content'); await p.locator('umb-micro-tab-bar button.tab').last().click(); await shot('2-more'); }
	if (want('3-editor')) {
		await go('section/content'); await p.locator('#caret-button').first().click(); await p.waitForTimeout(1000);
		await p.locator('umb-micro-drill li', { hasText: 'Features' }).locator('button.open').click(); await p.waitForTimeout(2000); await shot('3-editor');
	}
	if (want('5-logs')) { await go('section/settings/workspace/logviewer/view/search'); await p.getByText('Warning', { exact: true }).locator('visible=true').first().click(); await p.waitForTimeout(1500); await shot('5-logs'); }
	if (want('6-indexes')) { await go('section/settings'); await p.locator('umb-section-sidebar uui-menu-item[label="Search"]').first().click(); await p.waitForTimeout(2000); await shot('6-indexes'); }
	if (want('7-drill')) {
		await go('section/settings'); await p.locator('#caret-button').first().click(); await p.waitForTimeout(1000);
		await p.locator('umb-micro-drill li', { hasText: 'Pages' }).locator('button.drill').click(); await shot('7-drill');
	}
	if (want('8-media')) { await go('section/media'); await p.getByText('Sample Images', { exact: true }).locator('visible=true').first().click(); await p.waitForTimeout(2000); await shot('8-media'); }
	await browser.close();
})().catch((e) => {
	console.error(e);
	process.exit(1);
});
