/**
 * Marks a workspace footer with nothing to show on a phone with `micro-empty`, so CSS can
 * drop the blank band it leaves above the tab bar. A footer counts as empty when it has no
 * workspace actions and nothing slotted into it. Its footer apps (the breadcrumb) don't
 * count: they're hidden on phones.
 */
export function installEmptyFooter() {
	customElements.whenDefined('umb-workspace-footer').then(() => {
		const proto = (customElements.get('umb-workspace-footer') as any)?.prototype;
		if (!proto) return;
		const firstUpdated = proto.firstUpdated;
		proto.firstUpdated = function (this: HTMLElement, ...args: Array<unknown>) {
			const result = firstUpdated?.apply(this, args);
			watch(this);
			return result;
		};
	});
}

function watch(footer: HTMLElement) {
	const root = footer.shadowRoot;
	if (!root) return;
	const actions = root.querySelector('umb-extension-with-api-slot');
	const slots = [...root.querySelectorAll('slot')];
	if (!actions) return;
	const check = () => {
		const hasActions = actions.children.length > 0 || (actions.shadowRoot?.children.length ?? 0) > 0;
		const hasSlotted = slots.some((slot) => slot.assignedElements({ flatten: true }).length > 0);
		footer.toggleAttribute('micro-empty', !hasActions && !hasSlotted);
	};
	const observer = new MutationObserver(check);
	observer.observe(actions, { childList: true });
	if (actions.shadowRoot) observer.observe(actions.shadowRoot, { childList: true });
	slots.forEach((slot) => slot.addEventListener('slotchange', check));
	check();
}
