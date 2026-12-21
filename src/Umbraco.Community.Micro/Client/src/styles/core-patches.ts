import { css, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY } from '../narrow.js';
import { patchElementStyles } from './patch-element-styles.js';

const narrow = unsafeCSS(MICRO_NARROW_QUERY);

/** Narrow-screen fixes to core layout elements that the editors are built from. */
export function patchCoreStyles() {
	// Text boxes: 44px tall, a comfortable target for a finger, rather than core's 33px. Set once on the
	// app, so inputs that set their own height (sort order numbers, compact filters) keep it.
	patchElementStyles(
		'umb-app',
		css`
			@media ${narrow} {
				:host {
					--uui-input-height: 44px;
				}
			}
		`,
	);

	// Workspace views (Content, Info, and any a package adds): a segmented control on a row of its own
	// under the name, as a phone app switches views, rather than core's tabs squeezed beside the name.
	// Labels only; the icons are for the desktop's tall tabs. The control is core's own tab group, so
	// views that don't fit still go behind its … button.
	patchElementStyles(
		'umb-workspace-editor',
		css`
			@media ${narrow} {
				uui-tab-group[slot='navigation'] {
					box-sizing: border-box;
					width: 100%;
					height: auto;
					padding: 2px;
					border-radius: 9px;
					background: var(--uui-color-surface-alt);
					--uui-tab-divider: transparent;
				}
				uui-tab-group[slot='navigation'] uui-tab {
					flex: 1 1 auto;
					height: 36px;
					border-radius: 7px;
					font-size: var(--uui-type-small-size, 13px);
					font-weight: 600;
					color: var(--uui-color-text);
					--uui-tab-text: var(--uui-color-text);
					--uui-tab-text-active: var(--uui-color-text);
					--uui-tab-text-hover: var(--uui-color-text);
					--uui-tab-padding-horizontal: var(--uui-size-space-3);
					/* No underline: the selected segment is the raised one. UUI versions name its colour differently. */
					--uui-color-current: transparent;
					--uui-color-current-emphasis: transparent;
					--uui-color-current-standalone: transparent;
				}
				uui-tab-group[slot='navigation'] uui-tab[active] {
					background: var(--uui-color-surface);
					box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
				}
				uui-tab-group[slot='navigation'] div[slot='icon'] {
					display: none;
				}
				umb-badge {
					font-size: var(--uui-type-small-size, 12px);
				}
			}
		`,
	);
	// The editor's … (entity actions) beside the name: a 44px target, rather than 30px wide.
	patchElementStyles(
		'umb-workspace-entity-action-menu',
		css`
			@media ${narrow} {
				:host {
					margin-left: 0;
					margin-right: var(--uui-size-space-2);
				}
				umb-entity-actions-dropdown {
					height: auto;
					min-width: 44px;
					--uui-button-height: 44px;
				}
			}
		`,
	);
	// The segmented control's segments share its width.
	patchElementStyles(
		'uui-tab-group',
		css`
			@media ${narrow} {
				:host([slot='navigation']) #main {
					flex: 1;
					min-width: 0;
				}
				:host([slot='navigation']) #grid {
					flex: 1;
					min-height: 0;
				}
			}
		`,
	);

	// Tabs: core's 70px minimum is for tall, labelled desktop tabs.
	patchElementStyles(
		'uui-tab',
		css`
			@media ${narrow} {
				#button {
					min-width: 48px;
					min-height: 0;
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
					border-bottom: var(--micro-row-divider, none);
				}
				#label-button {
					grid-column: 1;
					grid-row: 1;
					min-height: 48px;
					padding-inline-start: var(--micro-row-inset, var(--uui-size-space-4));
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
				}
				#caret-button uui-symbol-expand {
					transform: none;
				}
				#loader {
					grid-column: 1 / -1;
				}
			}
			/* Phones can't hover, so a row's … and + would only show once it's open. */
			@media ${narrow} and (hover: none) {
				:host(:not([disabled])) #actions-container {
					opacity: 1;
					width: auto;
				}
			}
		`,
	);

	// Sidebar menu headings (Structure, Templating, Content...): core gives each the header's 70px
	// height. On a phone they're small labels over their rows, lined up with the rows' icons.
	const menuHeading = css`
		@media ${narrow} {
			h3 {
				height: auto;
				min-height: 0;
				padding: var(--uui-size-space-5) var(--uui-size-space-5) var(--uui-size-space-2);
				font-size: 12px;
				font-weight: 700;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				color: var(--uui-color-text-alt);
			}
			#header {
				padding: var(--uui-size-space-3) var(--uui-size-space-3) 0 0;
			}
			#header h3 {
				padding-block: 0;
			}
		}
	`;
	for (const tag of ['umb-section-sidebar-menu', 'umb-section-sidebar-menu-with-entity-actions']) {
		patchElementStyles(tag, menuHeading);
	}

	// Publishing and reference dialogs set a desktop min-width (460-600px) on themselves. Without it they
	// keep a margin from the screen's edges, so they still read as dialogs on the narrowest phones.
	const fitDialog = css`
		@media ${narrow} {
			:host {
				min-width: 0 !important;
				max-width: calc(100vw - 2 * var(--uui-size-space-4));
			}
		}
	`;
	for (const tag of [
		'umb-content-publish-modal',
		'umb-content-unpublish-modal',
		'umb-document-schedule-modal',
		'umb-document-publish-with-descendants-modal',
		'umb-element-publish-modal',
		'umb-element-unpublish-modal',
		'umb-element-schedule-modal',
		'umb-entity-references-modal',
	]) {
		patchElementStyles(tag, fitDialog);
	}

	// Schedule dialogs: publish and unpublish dates one above the other.
	const stackDates = css`
		@media ${narrow} {
			.publish-date {
				flex-direction: column;
				gap: 0;
			}
			.publish-date > uui-form-layout-item:first-child {
				border-right: 0;
				border-bottom: 1px dashed var(--uui-color-border);
			}
		}
	`;
	patchElementStyles('umb-document-schedule-modal', stackDates);
	patchElementStyles('umb-element-schedule-modal', stackDates);

	// Dialogs (confirm, publish, schedule...): less padding, and the buttons wrap.
	patchElementStyles(
		'uui-dialog-layout',
		css`
			@media ${narrow} {
				:host {
					padding: var(--uui-size-6) var(--uui-size-5);
				}
				#actions {
					flex-wrap: wrap;
					margin-top: var(--uui-size-6);
				}
			}
		`,
	);

	// Touch screens can't hover, so actions that appear on hover (remove, copy, settings) are always shown;
	// on a phone-sized screen too, where cards are the main view.
	const showCardActions = css`
		@media (hover: none), ${narrow} {
			slot[name='actions'] {
				opacity: 1 !important;
			}
		}
	`;
	for (const tag of ['uui-card-media', 'uui-card-content-node', 'uui-card-block-type', 'uui-card-user']) {
		patchElementStyles(tag, showCardActions);
	}
	// The same for picked items in pickers (documents, elements, members, users...): their remove and
	// edit actions.
	const showRefActions = css`
		@media (hover: none) {
			#actions-container {
				opacity: 1 !important;
			}
		}
	`;
	// A property's … menu (copy, paste, clear...), and a property's actions in the document type designer.
	patchElementStyles(
		'umb-property',
		css`
			@media (hover: none) {
				#action-menu {
					opacity: 1;
				}
			}
		`,
	);
	patchElementStyles(
		'umb-content-type-design-editor-property',
		css`
			@media (hover: none) {
				#editor uui-action-bar {
					opacity: 1;
				}
			}
		`,
	);
	// The designer's tabs share a row with Compositions and Reorder, which leaves
	// them a few letters wide on a phone, and too narrow for their sort order
	// numbers in reorder mode. Give the tabs a row of their own.
	patchElementStyles(
		'umb-content-type-design-editor',
		css`
			@media ${narrow} {
				#header:has(uui-tab-group) {
					flex-wrap: wrap;
				}
				#header:has(uui-tab-group) #container-list {
					flex-basis: 100%;
				}
				#header:has(uui-tab-group) #actions {
					margin-inline-start: auto;
					padding-block: var(--uui-size-space-2);
				}
			}
		`,
	);
	// A designer group's name has a 200px minimum, which pushes its sort order
	// number (or delete button) onto a line of its own on a phone.
	patchElementStyles(
		'umb-content-type-design-editor-group',
		css`
			@media ${narrow} {
				#group-name {
					min-width: 0;
				}
				div[slot='header-actions'] {
					padding-inline-start: 0;
				}
			}
		`,
	);
	for (const tag of [
		'uui-ref-node',
		'uui-ref-node-data-type',
		'uui-ref-node-document-type',
		'uui-ref-node-form',
		'uui-ref-node-member',
		'uui-ref-node-package',
		'uui-ref-node-user',
		// Core's own refs built on uui-ref-node.
		'umb-ref-data-type',
		'umb-ref-item',
		'umb-ref-manifest',
		'umb-ref-property-editor-ui',
		'umb-ref-section',
		'umb-user-group-ref',
	]) {
		patchElementStyles(tag, showRefActions);
	}
	const blockEntries: Array<[string, string]> = [
		['umb-block-list-entry', '--umb-block-list-entry-actions-opacity'],
		['umb-block-grid-entry', '--umb-block-grid-entry-actions-opacity'],
		['umb-block-single-entry', '--umb-block-single-entry-actions-opacity'],
		['umb-rte-block', '--umb-block-entry-actions-opacity'],
	];
	for (const [tag, variable] of blockEntries) {
		patchElementStyles(
			tag,
			css`
				@media (hover: none) {
					:host {
						${unsafeCSS(variable)}: 1 !important;
					}
				}
			`,
		);
	}

	// Block list rows: the always-shown actions sit beside the label instead of over it.
	patchElementStyles(
		'umb-block-list-entry',
		css`
			@media (hover: none) {
				.umb-block-list__block {
					display: grid;
					/* Room for four actions, so cards line up whether a block has three or four. */
					grid-template-columns: minmax(0, 1fr) minmax(min-content, 113px);
					align-items: center;
					gap: var(--uui-size-space-2);
				}
				.umb-block-list__block > umb-extension-slot {
					grid-column: 1;
					grid-row: 1;
					min-width: 0;
					overflow: hidden;
				}
				#actions {
					grid-column: 2;
					grid-row: 1;
					position: static;
					justify-self: end;
				}
			}
		`,
	);

	// The block's card has a 250px minimum; beside its actions it must shrink, or it runs under them.
	patchElementStyles(
		'umb-ref-list-block',
		css`
			@media ${narrow} {
				uui-ref-node {
					min-width: 0;
				}
			}
		`,
	);

	// Reference cards (blocks, picked items): names take up to two lines instead of cutting off early.
	patchElementStyles(
		'uui-ref-node',
		css`
			@media ${narrow} {
				#name {
					white-space: normal;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					line-clamp: 2;
					overflow-wrap: anywhere;
				}
			}
		`,
	);

	// Properties: half core's space between them, so more of a page fits on screen.
	patchElementStyles(
		'umb-property-layout',
		css`
			@media ${narrow} {
				:host {
					padding: var(--uui-size-space-4) 0;
				}
			}
		`,
	);

	// Global search: the search types are one row that scrolls sideways, as the log level chips do,
	// instead of four rows above the results.
	patchElementStyles(
		'umb-search-modal',
		css`
			@media ${narrow} {
				#search-providers {
					flex-wrap: nowrap;
					overflow-x: auto;
					scrollbar-width: none;
					overscroll-behavior-x: contain;
				}
				.search-provider {
					flex: none;
				}
			}
		`,
	);

	// User group header: a smaller icon button, and name fields that shrink instead of pushing the
	// actions off screen.
	patchElementStyles(
		'umb-user-group-workspace-editor',
		css`
			@media ${narrow} {
				#header,
				#editors,
				#name {
					min-width: 0;
				}
				#icon {
					height: 44px;
					width: 44px;
					font-size: var(--uui-size-6);
					flex: none;
				}
			}
		`,
	);

	// Name with alias: a read-only alias (relation types) truncates instead of running off screen.
	patchElementStyles(
		'umb-input-with-alias',
		css`
			@media ${narrow} {
				#name {
					min-width: 0;
				}
				#alias {
					min-width: 0;
					max-width: 45%;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
					align-self: center;
					padding: 0 var(--uui-size-space-3);
					opacity: 0.55;
				}
			}
		`,
	);

	// Info and details views lay out as content plus a 350px column; on a phone, one column.
	const singleColumn = css`
		@media ${narrow} {
			:host,
			#main {
				grid-template-columns: minmax(0, 1fr) !important;
				gap: var(--uui-size-space-4) !important;
			}
			:host([style]),
			:host {
				padding: var(--uui-size-space-4) !important;
			}
			#main {
				padding: 0 !important;
			}
		}
	`;
	for (const tag of [
		'umb-document-workspace-view-info',
		'umb-document-blueprint-workspace-view-info',
		'umb-media-workspace-view-info',
		'umb-element-workspace-view-info',
		'umb-workspace-view-data-type-info',
		'umb-relation-type-detail-workspace-view',
		'umb-user-details-workspace-view',
		'umb-user-group-details-workspace-view',
	]) {
		patchElementStyles(tag, singleColumn);
	}

	// Dropdown menus (the … entity actions and others built on umb-dropdown) open as a sheet along the
	// bottom of the screen, above the tab bar, instead of hanging off their button. The popover is in the
	// top layer and positioned with an inline transform and margin, so these need !important.
	patchElementStyles(
		'umb-dropdown',
		css`
			@media ${narrow} {
				#dropdown-popover {
					position: fixed !important;
					inset: auto var(--uui-size-space-3)
						calc(var(--micro-tab-bar-height, 56px) + env(safe-area-inset-bottom, 0px) + var(--uui-size-space-3))
						var(--uui-size-space-3) !important;
					width: auto !important;
					transform: none !important;
					margin: 0 !important;
					max-height: 70dvh;
					overflow-y: auto;
					overscroll-behavior: contain;
					border-radius: var(--uui-border-radius-3, 12px);
					box-shadow: var(--uui-shadow-depth-5, 0 8px 32px rgba(0, 0, 0, 0.3));
				}
				#dropdown-popover::backdrop {
					background: rgba(0, 0, 0, 0.3);
				}
			}
		`,
	);
	patchElementStyles(
		'umb-entity-actions-dropdown',
		css`
			@media ${narrow} {
				umb-entity-action-list {
					display: block;
				}
			}
		`,
	);

	// Collection toolbar (Create, filter, filters, view switcher): one row that scrolls sideways when the
	// filters don't fit, with the filter field shrinking first.
	patchElementStyles(
		'umb-collection-toolbar',
		css`
			@media ${narrow} {
				:host {
					gap: var(--uui-size-space-2);
					min-width: 0;
					overflow-x: auto;
					scrollbar-width: none;
				}
				:host > * {
					flex-shrink: 0;
				}
				#slot {
					flex: 1 1 0;
					flex-shrink: 1;
					min-width: 120px;
				}
			}
		`,
	);

	// Collection card views (content list views): one card per row, so names have room.
	patchElementStyles(
		'umb-card-collection-view',
		css`
			@media ${narrow} {
				#card-grid {
					grid-template-columns: minmax(0, 1fr);
					gap: var(--uui-size-space-3);
				}
			}
		`,
	);

	// Document cards in those views are as tall as their content, rather than 180px.
	patchElementStyles(
		'umb-document-collection-item-card',
		css`
			@media ${narrow} {
				uui-card-content-node {
					min-height: 0;
				}
			}
		`,
	);

	// Media grid: two thumbnails per row instead of one 200px-wide card.
	patchElementStyles(
		'umb-media-grid-collection-view',
		css`
			@media ${narrow} {
				#media-grid {
					grid-template-columns: repeat(2, minmax(0, 1fr));
					gap: var(--uui-size-space-3);
				}
			}
		`,
	);

	// Headers: less side padding, and the headline/name can shrink.
	patchElementStyles(
		'umb-body-layout',
		css`
			@media ${narrow} {
				/* The views (a segmented control, see umb-workspace-editor) take a row of their own under the name. */
				#header {
					flex-wrap: wrap;
					height: auto;
					min-height: var(--umb-header-layout-height);
				}
				#header-slot {
					padding: 0 var(--uui-size-space-4);
					flex: 1 1 200px;
					height: var(--umb-header-layout-height);
				}
				#navigation-slot {
					flex: 1 1 100%;
					height: auto;
					box-sizing: border-box;
					padding: 0 var(--uui-size-space-4) var(--uui-size-space-3);
				}
				:host([header-fit-height]) #header {
					min-height: 0;
				}
				:host([header-fit-height]) #header-slot {
					height: auto;
				}
				#header-slot + #action-menu-slot {
					max-height: var(--umb-header-layout-height);
				}
				#headline {
					margin: 0 var(--uui-size-space-4);
					/* Keep the header's height when the tabs wrap below a headline. */
					flex: 1 1 auto;
					line-height: var(--umb-header-layout-height);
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
	// onto another line when they don't fit. The workspace actions sit in an extension slot; that is
	// display: contents, so they wrap together with Close (in a modal) as items of the footer's
	// actions row, rather than as a block that pushes Close onto a line of its own.
	patchElementStyles(
		'umb-workspace-footer',
		css`
			@media ${narrow} {
				/* Nothing to show: see footer/empty-footer.ts. */
				:host([micro-empty]) {
					display: none;
				}
				umb-extension-slot:not([slot]) {
					display: none;
				}
				umb-extension-with-api-slot {
					display: contents;
				}
				uui-button[slot='actions'] {
					--uui-button-padding-left-factor: 1.5;
					--uui-button-padding-right-factor: 1.5;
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

	// Footer buttons with half core's side padding, so Save and preview, Save and Save and publish fit
	// on one row of a phone.
	for (const tag of ['umb-workspace-action', 'umb-save-and-preview-workspace-action']) {
		patchElementStyles(
			tag,
			css`
				@media ${narrow} {
					uui-button {
						--uui-button-padding-left-factor: 1.5;
						--uui-button-padding-right-factor: 1.5;
					}
				}
			`,
		);
	}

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
	// Rollback: versions above the selected version instead of beside it, and its alias/value table as
	// a list, each value under its alias.
	patchElementStyles(
		'umb-content-rollback-modal',
		css`
			@media ${narrow} {
				#main {
					flex-direction: column;
					height: auto;
				}
				#box-left {
					flex: none;
					max-width: none;
					height: auto;
					max-height: 40dvh;
				}
				#box-right {
					flex: none;
					height: auto;
					overflow: visible;
				}
				.rollback-item {
					flex-wrap: wrap;
					gap: var(--uui-size-space-3);
					padding: var(--uui-size-space-4);
				}
				uui-table,
				uui-table-row,
				uui-table-cell {
					display: block;
				}
				uui-table-head,
				uui-table-column {
					display: none;
				}
				uui-table-row {
					padding: var(--uui-size-space-3) var(--uui-size-space-4);
					border-top: 1px solid var(--uui-color-border);
					border-radius: 0;
				}
				uui-table-head-cell,
				uui-table-cell {
					border: none !important;
					border-radius: 0 !important;
				}
				uui-table-cell {
					height: auto;
					padding: 0;
					overflow-wrap: anywhere;
				}
				uui-table-cell:first-child {
					font-weight: 700;
					margin-bottom: var(--uui-size-space-1);
				}
			}
		`,
	);

	// Redirect URL management: one card per redirect, from above to, with the culture and date
	// underneath and delete on the right.
	patchElementStyles(
		'umb-dashboard-redirect-management',
		css`
			@media ${narrow} {
				:host {
					padding: var(--uui-size-space-4);
				}
				#redirect-actions {
					flex-wrap: wrap;
					gap: var(--uui-size-space-3);
				}
				#search-wrapper {
					flex: 1 1 100%;
				}
				#search-wrapper uui-input {
					flex: 1;
					min-width: 0;
				}
				uui-table {
					display: block;
				}
				uui-table-head {
					display: none;
				}
				uui-table-row {
					display: grid;
					grid-template-columns: 24px minmax(0, 1fr) auto;
					grid-template-areas:
						'from from actions'
						'arrow to actions'
						'culture date actions';
					column-gap: var(--uui-size-space-2);
					padding: var(--uui-size-space-3) var(--uui-size-space-4);
					border-top: 1px solid var(--uui-color-border);
					border-radius: 0;
				}
				uui-table-row:first-of-type {
					border-top: none;
				}
				uui-table-cell {
					display: block;
					padding: 0;
					height: auto;
					border: none;
					overflow-wrap: anywhere;
				}
				uui-table-cell:nth-child(1) {
					grid-area: culture;
					color: var(--uui-color-text-alt);
				}
				uui-table-cell:nth-child(2) {
					grid-area: from;
				}
				uui-table-cell:nth-child(3) {
					grid-area: arrow;
				}
				uui-table-cell:nth-child(4) {
					grid-area: to;
				}
				uui-table-cell:nth-child(5) {
					grid-area: date;
					font-size: var(--uui-type-small-size);
					color: var(--uui-color-text-alt);
				}
				uui-table-cell:nth-child(6) {
					grid-area: actions;
					align-self: center;
				}
			}
		`,
	);
	// Umbraco 17 and 18's Examine Management dashboard (19 replaces it with the Search workspace): search
	// results as one card per result, the name first, then score and id, with the fields on the right.
	// Columns added with the + button would be cells 5 and on, so on a phone the + is hidden.
	patchElementStyles(
		'umb-dashboard-examine-searcher',
		css`
			@media ${narrow} {
				.table-container uui-scroll-container {
					flex: 1;
					min-width: 0;
				}
				/* Extra columns don't fit a card; each result's fields button still shows every field. */
				.field-adder {
					display: none;
				}
				uui-table {
					display: block;
				}
				uui-table-head {
					display: none;
				}
				uui-table-row {
					display: grid;
					grid-template-columns: auto auto minmax(0, 1fr) auto;
					grid-template-areas:
						'name name name fields'
						'score id . fields';
					column-gap: var(--uui-size-space-3);
					align-items: center;
					padding: var(--uui-size-space-3) var(--uui-size-space-4);
					border-top: 1px solid var(--uui-color-border);
					border-radius: 0;
				}
				uui-table-row:first-of-type {
					border-top: none;
				}
				uui-table-cell {
					display: block;
					width: auto !important;
					height: auto;
					padding: 0;
					border: none;
				}
				uui-table-cell:nth-child(1) {
					grid-area: score;
				}
				uui-table-cell:nth-child(2) {
					grid-area: id;
				}
				uui-table-cell:nth-child(1),
				uui-table-cell:nth-child(2) {
					font-size: var(--uui-type-small-size);
					color: var(--uui-color-text-alt);
					white-space: nowrap;
				}
				uui-table-cell:nth-child(1)::before {
					content: 'Score ';
				}
				uui-table-cell:nth-child(2)::before {
					content: 'Id ';
				}
				uui-table-cell:nth-child(3) {
					grid-area: name;
					min-width: 0;
				}
				uui-table-cell:nth-child(4) {
					grid-area: fields;
				}
			}
		`,
	);
	// The media upload field (a media item's file) is at least 400px wide.
	patchElementStyles(
		'umb-input-upload-field',
		css`
			@media ${narrow} {
				#wrapper {
					min-width: 0;
					width: 100%;
				}
			}
		`,
	);
	// The media picker: two thumbnails per row, as in the Media section, and a toolbar that fits.
	patchElementStyles(
		'umb-media-picker-modal',
		css`
			@media ${narrow} {
				#toolbar {
					gap: var(--uui-size-space-3);
				}
				#search {
					min-width: 0;
				}
				#media-grid {
					grid-template-columns: repeat(2, minmax(0, 1fr));
					grid-auto-rows: 160px;
					gap: var(--uui-size-space-3);
				}
			}
		`,
	);
	// Code editors (templates, partial views, scripts, stylesheets): edge to edge, toolbar wraps.
	for (const tag of [
		'umb-template-code-editor-workspace-view',
		'umb-partial-view-code-editor-workspace-view',
		'umb-script-code-editor-workspace-view',
		'umb-stylesheet-code-editor-workspace-view',
	]) {
		patchElementStyles(
			tag,
			css`
				@media ${narrow} {
					uui-box {
						margin: 0;
						min-height: 0;
						border-radius: 0;
						--uui-border-radius: 0;
					}
					umb-code-editor {
						--editor-height: calc(100dvh - 260px);
					}
					#code-editor-menu-container,
					[slot='header-actions'] {
						display: flex;
						flex-wrap: wrap;
						justify-content: flex-start;
						gap: var(--uui-size-space-2);
					}
				}
			`,
		);
	}
	// Box headers wrap their actions under the headline rather than squeezing it.
	patchElementStyles(
		'uui-box',
		css`
			@media ${narrow} {
				#header {
					flex-wrap: wrap;
					row-gap: var(--uui-size-space-3);
				}
			}
		`,
	);

	// The sign-in view shown when a session times out pads its layout on the left only, for the desktop's
	// side image, which is hidden below 900px, so on a phone the form sat off-centre.
	patchElementStyles(
		'umb-auth-view',
		css`
			@media ${narrow} {
				#layout {
					padding: 0;
				}
			}
		`,
	);
}
