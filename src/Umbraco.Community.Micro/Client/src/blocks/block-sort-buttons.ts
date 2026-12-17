import { css, html, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { UMB_BLOCK_LIST_ENTRIES_CONTEXT } from '@umbraco-cms/backoffice/block-list';
import { MICRO_NARROW_QUERY, microNarrow } from '../narrow.js';
import { patchElementStyles } from '../styles/patch-element-styles.js';

/**
 * A block list's sort mode (Sort, in the property's … actions) lists the blocks as compact rows to drag,
 * which may not work with a finger. On a phone, each row gets up and down buttons. They reorder the
 * blocks through the block list's entries context, as a finished drag does.
 *
 * `umb-block-list-entry`'s render, `_isSortMode`, `index` and `contentKey` are what Micro relies on; if
 * they change, rows in sort mode just have no buttons.
 */
export function installBlockSortButtons() {
	customElements.whenDefined('umb-block-list-entry').then(() => {
		const proto = (customElements.get('umb-block-list-entry') as any)?.prototype;
		if (!proto || typeof proto.render !== 'function' || typeof proto.consumeContext !== 'function') {
			console.warn('[micro] umb-block-list-entry has changed; block sort mode has no move buttons');
			return;
		}
		const firstUpdated = proto.firstUpdated;
		proto.firstUpdated = function (this: any, ...args: Array<unknown>) {
			this.consumeContext(UMB_BLOCK_LIST_ENTRIES_CONTEXT, (entries: any) => {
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
	});

	patchElementStyles(
		'umb-block-list-entry',
		css`
			@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
				.micro-sort-row {
					display: flex;
					align-items: center;
					gap: var(--uui-size-space-2);
				}
				.micro-sort-row > .umb-block-list__block {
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
		`,
	);
}
