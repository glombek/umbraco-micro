/**
 * Safari on iPhone zooms in on any text field whose text is under 16px, and core's are 14-15px, on the
 * login screen as in the editors. A maximum scale of 1 stops that zoom; iOS still lets people pinch to
 * zoom. Other browsers don't zoom on focus but would block pinch zoom, so only iOS gets it.
 */
export function onInit() {
	if (!CSS.supports('-webkit-touch-callout', 'none')) return;
	const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
	if (!viewport || /maximum-scale/.test(viewport.content)) return;
	viewport.content += ', maximum-scale=1';
}
