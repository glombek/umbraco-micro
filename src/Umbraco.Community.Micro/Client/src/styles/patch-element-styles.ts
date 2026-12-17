import type { CSSResult } from '@umbraco-cms/backoffice/external/lit';
import { deepQueryAll } from '../narrow.js';

/**
 * Adds styles to a core Lit element's shadow root, for instances created from now on and for the ones
 * already on the page. Lit adopts a class's `elementStyles` when it creates each instance's shadow
 * root, so we append to that list.
 *
 * This reaches into core's internal markup (ids and parts inside shadow roots), which can change
 * between versions, so every patch should be wrapped in the narrow media query and be harmless if a
 * selector stops matching.
 */
export function patchElementStyles(tagName: string, styles: CSSResult) {
	customElements.whenDefined(tagName).then(() => {
		const ctor = customElements.get(tagName) as any;
		const sheet = styles.styleSheet;
		if (!ctor || !sheet) return;
		if (Array.isArray(ctor.elementStyles) && !ctor.elementStyles.includes(styles)) {
			ctor.elementStyles.push(styles);
		} else if (!Array.isArray(ctor.elementStyles)) {
			console.warn(`[micro] ${tagName} is not a Lit element; styles not patched`);
			return;
		}
		for (const el of deepQueryAll<HTMLElement>(tagName)) {
			const root = el.shadowRoot;
			if (root && !root.adoptedStyleSheets.includes(sheet)) {
				root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
			}
		}
	});
}
