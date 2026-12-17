import { css, customElement, html, nothing, repeat, state } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UMB_COLLECTION_CONTEXT } from '@umbraco-cms/backoffice/collection';
import { UMB_EDIT_SEARCH_INDEX_WORKSPACE_PATH_PATTERN } from '@umbraco-cms/backoffice/search-management';
import type { UmbSearchIndex } from '@umbraco-cms/backoffice/search-management';

const HEALTH_COLOR: Record<string, string> = {
	Healthy: 'positive',
	Rebuilding: 'warning',
	Empty: 'default',
	Corrupted: 'danger',
	Unknown: 'default',
};

/**
 * Settings > Advanced > Search for phones: one card per index with its health and document count.
 * The ⋯ button holds the same entity actions as core's table (Rebuild); tapping the card opens the
 * index, as the link in core's table does.
 */
@customElement('umb-micro-search-index-list-view')
export class UmbMicroSearchIndexListViewElement extends UmbLitElement {
	@state() private _items: Array<UmbSearchIndex> = [];

	constructor() {
		super();
		this.consumeContext(UMB_COLLECTION_CONTEXT, (context) => {
			this.observe(context?.items, (items) => (this._items = (items as Array<UmbSearchIndex>) ?? []), '_items');
		});
	}

	override render() {
		return html`<ul>
			${repeat(
				this._items,
				(item) => item.unique,
				(item) => this.#renderItem(item),
			)}
		</ul>`;
	}

	#renderItem(item: UmbSearchIndex) {
		const href = UMB_EDIT_SEARCH_INDEX_WORKSPACE_PATH_PATTERN.generateAbsolute({ unique: item.unique });
		const loading = item.state === 'loading';
		return html`<li>
			<a href=${href}>
				<uui-icon name="icon-search"></uui-icon>
				<span class="text">
					<strong>${item.name || item.unique}</strong>
					<span class="meta">
						${loading
							? html`<uui-loader-bar></uui-loader-bar>`
							: html`<uui-tag look="secondary" color=${HEALTH_COLOR[item.healthStatus] ?? 'default'}
										>${this.localize.term('searchManagement_healthStatus', item.healthStatus)}</uui-tag
									>
									<span
										>${this.localize.term(
											'searchManagement_documentCount',
											this.localize.number(item.documentCount),
										)}</span
									>`}
					</span>
				</span>
			</a>
			${loading
				? nothing
				: html`<umb-entity-actions-table-column-view
						.value=${{ entityType: item.entityType, unique: item.unique, name: item.unique }}></umb-entity-actions-table-column-view>`}
		</li>`;
	}

	static override styles = css`
		:host {
			display: block;
		}
		ul {
			list-style: none;
			margin: 0;
			padding: 0;
			display: flex;
			flex-direction: column;
			gap: var(--uui-size-space-2);
		}
		li {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-2);
			padding-right: var(--uui-size-space-2);
			background: var(--uui-color-surface);
			border: 1px solid var(--uui-color-border);
			border-radius: var(--uui-border-radius, 3px);
		}
		a {
			flex: 1 1 auto;
			min-width: 0;
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-4);
			padding: var(--uui-size-space-4);
			color: var(--uui-color-text);
			text-decoration: none;
		}
		a > uui-icon {
			font-size: 18px;
			color: var(--uui-color-text-alt);
		}
		.text {
			display: flex;
			flex-direction: column;
			gap: var(--uui-size-space-2);
			min-width: 0;
		}
		strong {
			overflow-wrap: anywhere;
		}
		.meta {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: var(--uui-size-space-3);
			color: var(--uui-color-text-alt);
			font-size: 12px;
		}
	`;
}

export default UmbMicroSearchIndexListViewElement;

declare global {
	interface HTMLElementTagNameMap {
		'umb-micro-search-index-list-view': UmbMicroSearchIndexListViewElement;
	}
}
