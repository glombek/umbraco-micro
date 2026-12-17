import { microNarrow } from '../narrow.js';

/** Input types that bring up an on-screen keyboard. */
const TEXT_INPUTS = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number', '']);
const touch = window.matchMedia('(hover: none)');

/** The focused element, looking inside shadow roots. */
function deepActiveElement(): Element | null {
	let el: Element | null = document.activeElement;
	while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
	return el;
}

function takesTyping(el: Element | null): boolean {
	if (!el) return false;
	if (el instanceof HTMLTextAreaElement) return !el.readOnly;
	if (el instanceof HTMLInputElement) return TEXT_INPUTS.has(el.type) && !el.readOnly;
	return el instanceof HTMLElement && el.isContentEditable;
}

/** How soon after a tap a field must take focus to count as the person typing. */
const GESTURE_MS = 1000;

/**
 * While a text field has focus on a touch screen, the on-screen keyboard covers the bottom of the
 * page, and the tab bar would sit just above it, taking height from the editor. Mark the backoffice
 * and the tab bar with `micro-typing` so CSS can hide the bar until the field loses focus.
 *
 * Only a field tapped into counts: phones don't open the keyboard for a field that focuses itself
 * as a page loads, but do when it's then tapped. And a field that is removed while focused fires no focusout, so while
 * the bar is hidden we check again every so often.
 */
export function installTypingWatch(backoffice: Element, tabBar: Element) {
	let lastTap = -Infinity;
	let field: Element | null = null;
	let frame = 0;
	let timer = 0;

	const update = () => {
		frame = 0;
		const active = deepActiveElement();
		if (active && takesTyping(active) && performance.now() - lastTap < GESTURE_MS) field = active;
		else if (active !== field) field = null;
		const typing = touch.matches && microNarrow.matches && !!field && field.isConnected && takesTyping(field);
		backoffice.toggleAttribute('micro-typing', typing);
		tabBar.toggleAttribute('micro-typing', typing);
		if (typing && !timer) timer = window.setInterval(update, 500);
		if (!typing && timer) {
			clearInterval(timer);
			timer = 0;
		}
	};
	// Wait a frame: moving from one field to the next blurs before it focuses.
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};

	// A tap can land on a field that already has focus (one that focused itself), with no focusin.
	document.addEventListener(
		'pointerdown',
		() => {
			lastTap = performance.now();
			schedule();
		},
		true,
	);
	document.addEventListener('focusin', schedule, true);
	document.addEventListener('focusout', schedule, true);
}
