// Renders icon.svg to the package icon and the home screen icons.
//   node tools/icons.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const icons = path.join(root, 'src/Umbraco.Community.Micro/Client/public/icons');
const svg = fs.readFileSync(path.join(root, 'icon.svg'), 'utf8');
const colour = svg.match(/fill="(#[0-9a-f]+)"/i)[1];

// iOS and maskable Android icons are cropped to the system's own shape, so they fill the square.
// The µ already sits inside the 80% safe zone of a maskable icon.
const outputs = [
	{ file: path.join(root, 'icon.png'), size: 128, square: false },
	{ file: path.join(icons, 'icon-192.png'), size: 192, square: false },
	{ file: path.join(icons, 'icon-512.png'), size: 512, square: false },
	{ file: path.join(icons, 'apple-touch-icon.png'), size: 180, square: true },
	{ file: path.join(icons, 'icon-maskable-512.png'), size: 512, square: true },
];

(async () => {
	const browser = await chromium.launch();
	for (const { file, size, square } of outputs) {
		const page = await browser.newPage({ viewport: { width: size, height: size } });
		const sized = svg.replace(/width="128" height="128"/, `width="${size}" height="${size}"`);
		const html = square ? sized.replace(/<circle [^>]*\/>/, `<rect width="128" height="128" fill="${colour}"/>`) : sized;
		await page.setContent(`<body style="margin:0;background:transparent">${html}</body>`);
		await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
		await page.close();
		console.log('wrote', path.relative(root, file));
	}
	await browser.close();
})();
