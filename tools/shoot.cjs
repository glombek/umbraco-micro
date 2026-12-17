// Screenshots of backoffice routes at phone size, for looking at layouts.
//   node tools/shoot.cjs <name>=<route> [...]      e.g. node tools/shoot.cjs settings=section/settings
// Writes tools/shots/<name>.png. Env as in login.cjs (W=360 H=780 for a small phone).
const fs = require('fs');
const path = require('path');
const { openPhone } = require('./login.cjs');

(async () => {
	const out = path.join(__dirname, 'shots');
	fs.mkdirSync(out, { recursive: true });
	const { browser, page, go } = await openPhone();
	for (const arg of process.argv.slice(2)) {
		const i = arg.indexOf('=');
		await go(arg.slice(i + 1));
		await page.screenshot({ path: path.join(out, `${arg.slice(0, i)}.png`) });
		console.log('shot', arg.slice(0, i), page.url());
	}
	await browser.close();
})().catch((e) => {
	console.error(e);
	process.exit(1);
});
