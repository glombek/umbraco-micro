/**
 * Below 800px wide the core layout (300px sidebar + 600px editor) can't fit, so Micro takes over. Phones
 * held sideways are wider than that but under 500px tall; they get Micro's layout too.
 */
export const MICRO_NARROW_QUERY = '(max-width: 799px), (max-height: 499px)';

/** Phones held sideways: little height to spare, so bars get shorter. */
export const MICRO_SHORT_QUERY = '(max-height: 499px)';

export const microNarrow = window.matchMedia(MICRO_NARROW_QUERY);

/** Calls back now and whenever the screen crosses the narrow breakpoint. Returns an unsubscribe. */
export function onNarrowChange(callback: (narrow: boolean) => void): () => void {
	const listener = (e: MediaQueryListEvent) => callback(e.matches);
	microNarrow.addEventListener('change', listener);
	callback(microNarrow.matches);
	return () => microNarrow.removeEventListener('change', listener);
}

/** Events the backoffice router fires on window when the URL changes. */
export const ROUTE_EVENTS = ['popstate', 'pushstate', 'replacestate', 'changestate'] as const;

export function onRouteChange(callback: () => void): () => void {
	ROUTE_EVENTS.forEach((e) => window.addEventListener(e, callback));
	return () => ROUTE_EVENTS.forEach((e) => window.removeEventListener(e, callback));
}

/** Finds the first element matching the selector, searching through open shadow roots. */
export function deepQuery<T extends Element>(selector: string, root: ParentNode = document): T | null {
	const direct = root.querySelector<T>(selector);
	if (direct) return direct;
	const all = root.querySelectorAll('*');
	for (const el of all) {
		if (el.shadowRoot) {
			const found = deepQuery<T>(selector, el.shadowRoot);
			if (found) return found;
		}
	}
	return null;
}

/** Every element matching the selector, searching through open shadow roots. */
export function deepQueryAll<T extends Element>(selector: string, root: ParentNode = document, out: Array<T> = []): Array<T> {
	root.querySelectorAll<T>(selector).forEach((el) => out.push(el));
	root.querySelectorAll('*').forEach((el) => {
		if (el.shadowRoot) deepQueryAll(selector, el.shadowRoot, out);
	});
	return out;
}

/** The complement of MICRO_NARROW_QUERY: core's layout. */
export const MICRO_WIDE_QUERY = '(min-width: 800px) and (min-height: 500px)';
