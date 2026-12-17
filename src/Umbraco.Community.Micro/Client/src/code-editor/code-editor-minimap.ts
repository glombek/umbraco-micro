import { deepQueryAll, microNarrow } from '../narrow.js';

/**
 * On a phone, core's code editor (templates, partial views, scripts, stylesheets, the code property editor)
 * hides its minimap: it takes a fifth of the width and is too small to use with a finger.
 *
 * Sets `disableMinimap` just before each editor creates Monaco, and on any editor that connected before this ran (core
 * updates Monaco's options when it changes). If the property is ever removed, the minimap simply stays.
 */
export function installCodeEditorMinimap() {
	customElements.whenDefined('umb-code-editor').then(() => {
		const proto = (customElements.get('umb-code-editor') as any)?.prototype;
		if (!proto || !('disableMinimap' in proto) && !proto.constructor?.elementProperties?.has?.('disableMinimap')) {
			console.warn('[micro] umb-code-editor has changed; the minimap stays on phones');
			return;
		}
		// Not connectedCallback: the browser reads that once, when the element is defined.
		const firstUpdated = proto.firstUpdated;
		proto.firstUpdated = function (this: any, ...args: Array<unknown>) {
			if (microNarrow.matches) this.disableMinimap = true;
			return firstUpdated?.apply(this, args);
		};
		if (microNarrow.matches) deepQueryAll<any>('umb-code-editor').forEach((el) => (el.disableMinimap = true));
	});
}
