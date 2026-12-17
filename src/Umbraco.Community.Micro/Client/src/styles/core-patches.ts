import { css, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY } from '../narrow.js';
import { patchElementStyles } from './patch-element-styles.js';

const narrow = unsafeCSS(MICRO_NARROW_QUERY);

/** Narrow-screen fixes to core layout elements that the editors are built from. */
export function patchCoreStyles() {
	// Workspace view tabs (Content, Info, ...): icons only, so the name field keeps its width.
	patchElementStyles(
		'umb-workspace-editor',
		css`
			@media ${narrow} {
				uui-tab-group[slot='navigation'] uui-tab {
					font-size: 0;
					min-width: 48px;
				}
				uui-tab-group[slot='navigation'] div[slot='icon'] {
					font-size: var(--uui-type-default-size, 14px);
				}
				umb-badge {
					font-size: var(--uui-type-small-size, 12px);
				}
			}
		`,
	);

	// Tree and menu rows: taller, with the expand chevron as a 48px target on the right.
	// In the navigator, tapping it opens the item's children as a screen (see micro-drill).
	patchElementStyles(
		'uui-menu-item',
		css`
			@media ${narrow} {
				#menu-item {
					grid-template-columns: 1fr auto 48px;
				}
				#label-button {
					grid-column: 1;
					grid-row: 1;
					min-height: 48px;
					padding-inline-start: var(--uui-size-space-4);
				}
				#actions-container {
					grid-column: 2;
					grid-row: 1;
				}
				#caret-button {
					grid-column: 3;
					grid-row: 1;
					justify-content: center;
					padding: 0;
					border-inline-start: 1px solid var(--uui-color-divider);
				}
				#caret-button uui-symbol-expand {
					transform: none;
				}
				#loader {
					grid-column: 1 / -1;
				}
			}
		`,
	);

	// Headers: less side padding, and the headline/name can shrink.
	patchElementStyles(
		'umb-body-layout',
		css`
			@media ${narrow} {
				#header-slot {
					padding: 0 var(--uui-size-space-4);
				}
				#headline {
					margin: 0 var(--uui-size-space-4);
				}
				#main:not([style]) {
					padding: var(--uui-size-space-4);
				}
				:host([main-no-padding]) #main {
					padding: 0;
				}
			}
		`,
	);

	// Footer actions (Save, Save and publish, ...): hide the breadcrumb, and let the buttons wrap
	// onto a second line when they don't fit. Core renders them in a display: contents element; we
	// make it a wrapping flex box.
	patchElementStyles(
		'umb-workspace-footer',
		css`
			@media ${narrow} {
				umb-extension-slot:not([slot]) {
					display: none;
				}
				umb-extension-with-api-slot {
					display: flex;
					flex-wrap: wrap;
					justify-content: flex-end;
					gap: var(--uui-size-space-2);
					min-width: 0;
				}
			}
		`,
	);
	patchElementStyles(
		'umb-footer-layout',
		css`
			@media ${narrow} {
				:host {
					height: auto;
					min-height: var(--umb-footer-layout-height);
					padding: var(--uui-size-space-2) 0;
				}
				#actions {
					margin: 0 var(--uui-size-space-3);
					min-width: 0;
					flex-wrap: wrap;
					justify-content: flex-end;
					align-items: center;
				}
			}
		`,
	);

	// Split-view workspaces size the editor as 100% minus a fixed footer height. With a wrapping
	// footer that pushes the buttons off screen, so let the editor take whatever is left instead.
	const splitView = css`
		@media ${narrow} {
			#splitViews {
				height: auto;
				flex: 1 1 0;
				min-height: 0;
			}
		}
	`;
	for (const tag of [
		'umb-document-workspace-split-view',
		'umb-document-blueprint-workspace-split-view',
		'umb-media-workspace-split-view',
		'umb-member-workspace-split-view',
		'umb-element-workspace-split-view',
	]) {
		patchElementStyles(tag, splitView);
	}

	// Log Viewer overview: one column, with the counts (errors, levels) first.
	patchElementStyles(
		'umb-log-viewer-overview-view',
		css`
			@media ${narrow} {
				:host {
					margin: var(--uui-size-space-4);
				}
				#logviewer-layout {
					grid-template-columns: minmax(0, 1fr);
					grid-template-areas:
						'info'
						'saved-searches'
						'common-messages';
				}
				#info {
					grid-template-columns: repeat(2, minmax(0, 1fr));
				}
			}
		`,
	);

	// Search > index detail: one column (search, then the stats box that core puts on the right).
	patchElementStyles(
		'umb-search-details-view',
		css`
			@media ${narrow} {
				:host {
					padding: var(--uui-size-space-4);
				}
				.container {
					grid-template-columns: minmax(0, 1fr);
				}
			}
		`,
	);
}
