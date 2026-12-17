import type { UmbControllerHostElement } from '@umbraco-cms/backoffice/controller-api';
import { UmbContextConsumerController } from '@umbraco-cms/backoffice/context-api';
import { UMB_MODAL_MANAGER_CONTEXT } from '@umbraco-cms/backoffice/modal';
import { deepQuery, microNarrow, onNarrowChange } from '../narrow.js';

/** Gap to the left of the bottom sidebar modal on a phone. */
const BASE_GAP = 12;
/** How much of each sidebar underneath stays visible, as a strip on the left. */
const STRIP = 10;
/** The gap core uses between stacked sidebars (uui-modal-container's default). */
const CORE_SIDEBAR_GAP = 64;

type ModalContainer = HTMLElement & { sidebarGap: number };
type SidebarModal = HTMLElement & { isClosing?: boolean };

/**
 * Sidebar modals (infinite editors, pickers) stack from the right and push the ones underneath left,
 * as on desktop. Core gives each one the full width minus 24px on a phone, so the layers underneath
 * end up off screen. On narrow screens we instead narrow every layer so each one underneath shows as
 * a 10px strip on the left, and the stack still reads as a stack.
 */
export function installModalStack(host: UmbControllerHostElement) {
	let container: ModalContainer | null = null;
	let observer: MutationObserver | undefined;

	const findContainer = (): ModalContainer | null => {
		if (container?.isConnected) return container;
		observer?.disconnect();
		container = deepQuery<ModalContainer>('uui-modal-container');
		if (container) {
			observer = new MutationObserver(() => apply());
			observer.observe(container, { childList: true });
		}
		return container;
	};

	const apply = () => {
		const c = findContainer();
		if (!c) return;
		const sidebars = Array.from(c.children).filter(
			(el): el is SidebarModal => el.localName === 'uui-modal-sidebar',
		);
		if (!microNarrow.matches) {
			c.sidebarGap = CORE_SIDEBAR_GAP;
			sidebars.forEach((s) => s.style.removeProperty('--uui-modal-sidebar-left-gap'));
			return;
		}
		const open = sidebars.filter((s) => !s.isClosing).length;
		const gap = BASE_GAP + Math.max(open - 1, 0) * STRIP;
		c.sidebarGap = STRIP;
		// An inline custom property on the host beats the :host rule that sets 24px.
		sidebars.forEach((s) => s.style.setProperty('--uui-modal-sidebar-left-gap', `${gap}px`));
	};

	// Re-apply whenever the set of open modals changes. The container renders a frame later.
	new UmbContextConsumerController(host, UMB_MODAL_MANAGER_CONTEXT, (manager) => {
		manager?.modals.subscribe(() => requestAnimationFrame(() => apply()));
	});
	onNarrowChange(() => apply());
}
