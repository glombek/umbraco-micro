import type { UmbControllerHostElement } from '@umbraco-cms/backoffice/controller-api';
import { css, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY, MICRO_SHORT_QUERY } from '../narrow.js';
import './micro-tab-bar.element.js';
import { installTypingWatch } from './typing.js';

/**
 * Height of the bottom tab bar that replaces the top header on narrow screens, as a custom property
 * on <umb-backoffice> that the tab bar inherits. Phones held sideways get a shorter, icon-only bar.
 */
const backofficeStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		:host {
			--micro-tab-bar-height: 56px;
		}
		umb-backoffice-header {
			display: none;
		}
		umb-backoffice-main {
			height: calc(100% - var(--micro-tab-bar-height) - env(safe-area-inset-bottom, 0px));
		}
		/* Typing on a touch screen: the tab bar is hidden (see typing.ts) and the keyboard covers the bottom. */
		:host([micro-typing]) umb-backoffice-main {
			height: 100%;
		}
	}
	@media ${unsafeCSS(MICRO_SHORT_QUERY)} {
		:host {
			--micro-tab-bar-height: 40px;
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

/** Sideways phones: shorter workspace headers, so the editor keeps some height. */
const shortDocumentStyles = css`
	@media ${unsafeCSS(MICRO_SHORT_QUERY)} {
		umb-app {
			--umb-header-layout-height: 52px;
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
	adopt(document, shortDocumentStyles.styleSheet);
	const app = document.querySelector('umb-app');
	if (app?.shadowRoot) adopt(app.shadowRoot, appStyles.styleSheet);
	adopt(backoffice.shadowRoot, backofficeStyles.styleSheet);
	let tabBar = backoffice.querySelector('umb-micro-tab-bar');
	if (!tabBar) {
		tabBar = document.createElement('umb-micro-tab-bar');
		backoffice.appendChild(tabBar);
		installTypingWatch(backoffice, tabBar);
	}
}
