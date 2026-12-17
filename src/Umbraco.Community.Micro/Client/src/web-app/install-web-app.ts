const BASE = '/App_Plugins/Umbraco.Community.Micro';

/** Navy of the tab bar, used for the browser chrome and the standalone app's status bar. */
export const MICRO_THEME_COLOR = '#1b264f';

function ensure(selector: string, create: () => HTMLElement) {
	if (!document.head.querySelector(selector)) document.head.appendChild(create());
}

function link(rel: string, href: string, extra: Record<string, string> = {}) {
	const el = document.createElement('link');
	el.rel = rel;
	el.href = href;
	for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v);
	return el;
}

function meta(name: string, content: string) {
	const el = document.createElement('meta');
	el.name = name;
	el.content = content;
	return el;
}

/**
 * Lets the backoffice be added to a phone's home screen as an app: a web app manifest, icons and a theme
 * colour. Browsers read these from the page when the person chooses "Add to Home Screen", so adding them
 * from script works. Nothing here is cached for offline use; the app is the live backoffice.
 */
export function installWebApp() {
	ensure('link[rel="manifest"]', () => link('manifest', `${BASE}/manifest.json`));
	ensure('link[rel="apple-touch-icon"]', () => link('apple-touch-icon', `${BASE}/icons/apple-touch-icon.png`));
	ensure('meta[name="theme-color"]', () => meta('theme-color', MICRO_THEME_COLOR));
	ensure('meta[name="apple-mobile-web-app-capable"]', () => meta('apple-mobile-web-app-capable', 'yes'));
	ensure('meta[name="apple-mobile-web-app-title"]', () => meta('apple-mobile-web-app-title', 'Umbraco'));
	ensure('meta[name="apple-mobile-web-app-status-bar-style"]', () =>
		meta('apple-mobile-web-app-status-bar-style', 'default'),
	);
}
