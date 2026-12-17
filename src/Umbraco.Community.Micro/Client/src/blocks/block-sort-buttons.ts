import { css, html, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { UMB_BLOCK_LIST_ENTRIES_CONTEXT } from '@umbraco-cms/backoffice/block-list';
import { UMB_BLOCK_GRID_ENTRIES_CONTEXT } from '@umbraco-cms/backoffice/block-grid';
import { MICRO_NARROW_QUERY, microNarrow } from '../narrow.js';
import { patchElementStyles } from '../styles/patch-element-styles.js';

/** The block editors with a sort mode: their entry element, its entries context, and the block's wrapper. */
const SORTABLE = [
	{ tag: 'umb-block-list-entry', context: UMB_BLOCK_LIST_ENTRIES_CONTEXT, block: '.umb-block-list__block' },
	{ tag: 'umb-block-grid-entry', context: UMB_BLOCK_GRID_ENTRIES_CONTEXT, block: '.umb-block-grid__block' },
];

/**
 * Block lists and block grids have a sort mode (Sort mode, in the property's … actions) that lists the
 * blocks as compact rows to drag, which may not work with a finger. On a phone, each row gets up and down
 * buttons. They reorder the blocks through the entries context, as a finished drag does. A block grid's
 * blocks move within their own area (or the grid's root); moving a block into another area is still a drag.
 *
 * The entry's render, `_isSortMode`, `contentKey` and `_name`, and the context's `getLayouts` and `setLayouts`,
 * are what Micro relies on; if they change, rows in sort mode just have no buttons.
 */
export function installBlockSortButtons() {
	for (const { tag, context, block } of SORTABLE) {
		customElements.whenDefined(tag).then(() => patchEntry(tag, context));
		patchElementStyles(tag, sortStyles(block));
	}
}

function patchEntry(tag: string, context: any) {
	const proto = (customElements.get(tag) as any)?.prototype;
	if (!proto || typeof proto.render !== 'function' || typeof proto.consumeContext !== 'function') {
		console.warn(`[micro] ${tag} has changed; its sort mode has no move buttons`);
		return;
	}
	const firstUpdated = proto.firstUpdated;
	proto.firstUpdated = function (this: any, ...args: Array<unknown>) {
		this.consumeContext(context, (entries: any) => {
			this.__microEntries = entries;
			this.requestUpdate();
		});
		return firstUpdated?.apply(this, args);
	};
	const render = proto.render;
	proto.render = function (this: any) {
		const block = render.call(this);
		const entries = this.__microEntries;
		if (!this._isSortMode || !microNarrow.matches || !entries?.getLayouts) return block;
		const layouts: Array<any> = entries.getLayouts() ?? [];
		const index = layouts.findIndex((layout) => layout.contentKey === this.contentKey);
		const move = (by: number) => {
			const current: Array<any> = entries.getLayouts() ?? [];
			const from = current.findIndex((layout) => layout.contentKey === this.contentKey);
			const to = from + by;
			if (from < 0 || to < 0 || to >= current.length) return;
			const reordered = [...current];
			reordered.splice(to, 0, ...reordered.splice(from, 1));
			entries.setLayouts(reordered);
		};
		const name = this._name ?? '';
		return html`<div class="micro-sort-row">
			${block}
			<span class="micro-move">
				<uui-button compact label="Move ${name} up" ?disabled=${index <= 0} @click=${() => move(-1)}>
					<uui-icon name="icon-arrow-up"></uui-icon>
				</uui-button>
				<uui-button
					compact
					label="Move ${name} down"
					?disabled=${index < 0 || index >= layouts.length - 1}
					@click=${() => move(1)}>
					<uui-icon name="icon-arrow-down"></uui-icon>
				</uui-button>
			</span>
		</div>`;
	};
}

const sortStyles = (block: string) => css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		.micro-sort-row {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-2);
		}
		.micro-sort-row > ${unsafeCSS(block)} {
			display: block;
			flex: 1;
			min-width: 0;
		}
		.micro-move {
			display: flex;
			flex: none;
		}
		.micro-move uui-button {
			--uui-button-height: 40px;
			width: 38px;
		}
	}
`;
