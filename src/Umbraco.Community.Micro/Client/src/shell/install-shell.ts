import type { UmbControllerHostElement } from '@umbraco-cms/backoffice/controller-api';
import { css, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY } from '../narrow.js';
import './micro-tab-bar.element.js';

/** Height of the bottom tab bar that replaces the top header on narrow screens. */
export const MICRO_TAB_BAR_HEIGHT = 56;

const backofficeStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		umb-backoffice-header {
			display: none;
		}
		umb-backoffice-main {
			height: calc(100% - ${MICRO_TAB_BAR_HEIGHT}px - env(safe-area-inset-bottom, 0px));
		}
	}
	@media not ${unsafeCSS(MICRO_NARROW_QUERY)} {
		umb-micro-tab-bar {
			display: none;
		}
	}
`;

/** Core gives <umb-app> min-width: 920px, so phones lay the page out at 920px and zoom out. */
const documentStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		umb-app {
			min-width: 0 !important;
			/* dvh: the visible height, so mobile browser toolbars don't cover the tab bar. */
			height: 100dvh !important;
		}
	}
`;

const appStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		#router-slot {
			height: 100% !important;
		}
	}
`;

function adopt(root: Document | ShadowRoot, sheet: CSSStyleSheet | undefined) {
	if (sheet && !root.adoptedStyleSheets.includes(sheet)) {
		root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
	}
}

/**
 * The entry point's host is <umb-backoffice>, which renders the header, the main area and a slot.
 * On narrow screens we hide the header (via a stylesheet in its shadow root; this relies on its
 * internal markup) and slot a bottom tab bar in its place.
 */
export function installShell(host: UmbControllerHostElement) {
	const backoffice = host.localName === 'umb-backoffice' ? host : host.closest('umb-backoffice');
	if (!backoffice?.shadowRoot) {
		console.warn('[micro] <umb-backoffice> not found; the narrow shell is disabled');
		return;
	}
	adopt(document, documentStyles.styleSheet);
	const app = document.querySelector('umb-app');
	if (app?.shadowRoot) adopt(app.shadowRoot, appStyles.styleSheet);
	adopt(backoffice.shadowRoot, backofficeStyles.styleSheet);
	if (!backoffice.querySelector('umb-micro-tab-bar')) {
		backoffice.appendChild(document.createElement('umb-micro-tab-bar'));
	}
}
