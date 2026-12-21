// Checks the README and the Marketplace listing link only to files that exist in the repo, by absolute URL.
// NuGet shows the README too, and hides images that aren't on a trusted domain or are relative.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const branch = 'claude/micro-barebones';
const raw = `https://raw.githubusercontent.com/glombek/umbraco-micro/${branch}/`;
const blob = `https://github.com/glombek/umbraco-micro/blob/${branch}/`;
const errors = [];

function checkFile(url, prefix, where) {
	const file = url.slice(prefix.length).split('#')[0];
	if (!fs.existsSync(path.join(root, file))) errors.push(`${where}: ${url} names ${file}, which doesn't exist`);
}

const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
for (const [, url] of readme.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
	if (url.startsWith(raw)) checkFile(url, raw, 'README image');
	else errors.push(`README image: ${url} isn't under ${raw}`);
}
for (const [, url] of readme.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)\)/g)) {
	if (url.startsWith(blob)) checkFile(url, blob, 'README link');
	else if (!/^https:\/\//.test(url)) errors.push(`README link: ${url} is relative, which NuGet can't follow`);
}

const listing = JSON.parse(fs.readFileSync(path.join(root, 'umbraco-marketplace.json'), 'utf8'));
for (const { ImageUrl } of listing.Screenshots ?? []) {
	const prefix = `https://raw.githubusercontent.com/glombek/umbraco-micro/refs/heads/${branch}/`;
	if (ImageUrl.startsWith(prefix)) checkFile(ImageUrl, prefix, 'Marketplace screenshot');
	else errors.push(`Marketplace screenshot: ${ImageUrl} isn't under ${prefix}`);
}

if (errors.length) {
	console.error(errors.join('\n'));
	process.exit(1);
}
console.log('README and Marketplace listing links are absolute and point at files that exist.');
