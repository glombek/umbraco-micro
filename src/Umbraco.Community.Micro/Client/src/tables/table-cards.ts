import { css, html, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY, microNarrow } from '../narrow.js';
import { patchElementStyles } from '../styles/patch-element-styles.js';

const narrow = unsafeCSS(MICRO_NARROW_QUERY);

/**
 * On a phone, `<umb-table>` rows become cards: the icon or checkbox on the left, then each column's value
 * under its column name. Core's tables are used by most collections (languages, user groups, extensions,
 * members, list views in table mode...).
 *
 * The column names come from a `data-label` attribute on each cell. Core's cell renderer doesn't set one,
 * so Micro replaces `_renderRowCell` on the element's prototype with a copy that does, and marks cells that
 * have no value so their label can be left out. That method is
 * internal: if it disappears or changes shape, the cells just have no labels.
 */
export function installTableCards() {
	customElements.whenDefined('umb-table').then(() => {
		const proto = (customElements.get('umb-table') as any)?.prototype;
		if (!proto || typeof proto._renderRowCell !== 'function' || typeof proto._renderCellContent !== 'function') {
			console.warn('[micro] umb-table has changed; table cells are not labelled');
			return;
		}
		proto._renderRowCell = function (this: any, column: any, item: any) {
			const value = item.data?.find((data: any) => data.columnAlias === column.alias)?.value;
			const empty = !column.elementName && (value === undefined || value === null || value === '');
			return html`<uui-table-cell
				data-label=${column.name ?? ''}
				?data-empty=${empty}
				style="--uui-table-cell-padding: 0 var(--uui-size-5); text-align:${column.align ?? 'left'}; width: ${column.width ||
				'auto'};"
				?clip-text=${column.clipText}>
				${this._renderCellContent(column, item)}
			</uui-table-cell>`;
		};

		// Sortable tables (Sort children) sort by dragging, which may not work with a finger. On a phone,
		// the grip becomes up and down buttons. A move sets the table's items, as a drag does (which also
		// keeps its sorter in step), and fires the same `sorted` event, so the dialog saves the new order.
		const renderRowCheckboxCell = proto._renderRowCheckboxCell;
		if (typeof renderRowCheckboxCell !== 'function') return;
		proto._renderRowCheckboxCell = function (this: any, item: any) {
			if (this.sortable !== true || !microNarrow.matches) return renderRowCheckboxCell.call(this, item);
			const items: Array<any> = this.items ?? [];
			const index = items.findIndex((other) => other.id === item.id);
			// Table items have no name of their own; the first column with text is the name.
			const name = item.name ?? item.data?.find((data: any) => typeof data.value === 'string')?.value ?? '';
			const move = (by: number) => {
				const to = index + by;
				if (index < 0 || to < 0 || to >= items.length) return;
				const reordered = [...items];
				reordered.splice(to, 0, ...reordered.splice(index, 1));
				this.items = reordered;
				const sorted = new Event('sorted', { bubbles: true, composed: true });
				(sorted as any).getItemId = () => item.id;
				this.dispatchEvent(sorted);
			};
			return html`<uui-table-cell class="micro-move">
				<uui-button compact label="Move ${name} up" ?disabled=${index <= 0} @click=${() => move(-1)}>
					<uui-icon name="icon-arrow-up"></uui-icon>
				</uui-button>
				<uui-button
					compact
					label="Move ${name} down"
					?disabled=${index < 0 || index >= items.length - 1}
					@click=${() => move(1)}>
					<uui-icon name="icon-arrow-down"></uui-icon>
				</uui-button>
			</uui-table-cell>`;
		};
	});

	patchElementStyles(
		'umb-table',
		css`
			@media ${narrow} {
				uui-table {
					display: block;
				}
				uui-table-head {
					display: none;
				}
				uui-table-row {
					display: grid;
					grid-template-columns: 44px minmax(0, 1fr) auto;
					grid-auto-flow: row dense;
					align-items: center;
					padding: var(--uui-size-space-3) 0;
					border-top: 1px solid var(--uui-color-divider);
				}
				uui-table-row:first-of-type {
					border-top: 0;
				}
				uui-table-cell {
					display: block;
					grid-column: 2;
					width: auto !important;
					/* UUI clips text with max-width: 0, which only works in a table layout. */
					max-width: none;
					overflow-wrap: anywhere;
					height: auto;
					min-height: 0;
					padding: 2px var(--uui-size-space-4) !important;
					text-align: left !important;
					border: 0;
				}
				/* The icon or checkbox cell, and the children indicator, beside the name. */
				uui-table-cell:not([data-label]) {
					grid-column: 1;
					grid-row: 1;
					padding: 0 0 0 var(--uui-size-space-3) !important;
					text-align: center !important;
				}
				/* Columns without a name (the item's actions) end the name's row, as a block's … does. */
				uui-table-cell[data-label=''] {
					grid-column: 3;
					grid-row: 1;
					padding: 0 var(--uui-size-space-2) 0 0 !important;
					--uui-button-height: 44px;
					--micro-row-actions-shortcut: none;
					--micro-row-actions-more-width: 44px;
				}
				/* Up and down buttons, side by side, in place of a sortable table's grip. */
				:host([sortable]) uui-table-row {
					grid-template-columns: 84px minmax(0, 1fr) auto;
				}
				/* Rows to sort show their other columns as one small line each, without labels. */
				:host([sortable]) uui-table-cell[data-label]::before {
					display: none;
				}
				:host([sortable]) uui-table-cell[data-label] ~ uui-table-cell[data-label] {
					font-size: var(--uui-type-small-size, 12px);
					color: var(--uui-color-text-alt);
				}
				uui-table-cell.micro-move {
					display: flex;
					align-items: center;
					padding: 0 0 0 var(--uui-size-space-2) !important;
				}
				uui-table-cell.micro-move uui-button {
					--uui-button-height: 40px;
					width: 38px;
				}
				/* A column with no value for this row: no label over nothing. */
				uui-table-cell[data-label][data-empty] {
					display: none;
				}
				uui-table-cell[data-label]::before {
					content: attr(data-label);
					display: block;
					font-size: var(--uui-type-small-size, 12px);
					color: var(--uui-color-text-alt);
				}
				/* The first column is the item's name; it needs no label. Empty labels (actions) neither. */
				uui-table-cell:not([data-label]) + uui-table-cell[data-label]::before,
				uui-table-row > uui-table-cell[data-label]:first-child::before,
				uui-table-cell[data-label='']::before {
					display: none;
				}
				uui-table-cell:not([data-label]) + uui-table-cell[data-label],
				uui-table-row > uui-table-cell[data-label]:first-child {
					font-weight: 700;
					/* Core's names are compact buttons; without their padding they line up with the values below. */
					--uui-size-2: 0px;
				}
			}
		`,
	);

	// An item's actions in a table card: one … that opens all of them (the first, Create, among them), as a
	// block's does. The table's actions cell sets these properties; other uses of the bundle keep both buttons.
	patchElementStyles(
		'umb-entity-actions-bundle',
		css`
			@media ${narrow} {
				uui-action-bar > umb-entity-actions-dropdown ~ * {
					display: var(--micro-row-actions-shortcut, revert-layer);
				}
				umb-entity-actions-dropdown {
					min-width: var(--micro-row-actions-more-width, auto);
				}
			}
		`,
	);
}
