import { css, customElement, html, nothing, property, repeat, state } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UMB_ACTION_EVENT_CONTEXT } from '@umbraco-cms/backoffice/action';
import { onRouteChange } from '../narrow.js';
import { UMB_WORKSPACE_EDIT_PATH_PATTERN, UMB_WORKSPACE_PATH_PATTERN } from '@umbraco-cms/backoffice/workspace';

/** Children are loaded a page at a time, as core's tree does. */
const PAGE_SIZE = 50;

/** The parts of a core tree repository the drill-down uses. */
export interface MicroTreeRepository {
	requestTreeRootItems(args: any): Promise<{ data?: { items: Array<any>; total: number }; error?: unknown }>;
	requestTreeItemsOf(args: any): Promise<{ data?: { items: Array<any>; total: number }; error?: unknown }>;
}

/** One screen of the drill-down: a tree item and the repository of the tree it came from. */
export interface MicroDrillLevel {
	entityType: string;
	/** null for a tree's root (Document Types, Media, ...). */
	unique: string | null;
	name: string;
	icon?: string;
	repository: MicroTreeRepository;
	foldersOnly?: boolean;
}

/** A tree item's display name. Documents and media keep theirs per variant. */
export function treeItemName(item: any): string {
	return item?.name ?? item?.variants?.[0]?.name ?? item?.unique ?? '';
}

/** A tree item's icon, falling back the way core's tree items do. */
export function treeItemIcon(item: any): string {
	return (
		item?.icon ||
		item?.contentType?.icon ||
		item?.documentType?.icon ||
		item?.mediaType?.icon ||
		item?.memberType?.icon ||
		(item?.isFolder ? 'icon-folder' : 'icon-document')
	);
}

/**
 * A document whose type has a collection. Core's tree opens its Collection view, which can filter and
 * page, rather than listing its children.
 */
export function opensCollection(item: any): boolean {
	return item?.entityType === 'document' && item.noAccess !== true && !!(item.contentType ?? item.documentType)?.collection;
}

/** The workspace path that opens a document on its Collection view. */
export function collectionHref(sectionName: string, item: any): string {
	return (
		UMB_WORKSPACE_EDIT_PATH_PATTERN.generateAbsolute({ sectionName, entityType: item.entityType, unique: item.unique }) +
		'?openCollection=true'
	);
}

/** A document with no published variant, shown dimmed as core's tree does. */
function isDraft(item: any): boolean {
	const variants: Array<any> = item?.variants ?? [];
	return variants.length > 0 && variants.every((v) => v.state === 'Draft' || v.state === 'NotCreated');
}

/**
 * The item's flags (pending changes, scheduled, protected...) for core's entity signs, from the item
 * and its variants, as core's document tree item gathers them.
 */
function itemFlags(item: any): Array<{ alias: string }> {
	const aliases = new Set<string>();
	for (const flag of item?.flags ?? []) aliases.add(flag.alias);
	for (const variant of item?.variants ?? []) for (const flag of variant?.flags ?? []) aliases.add(flag.alias);
	if (item?.isProtected) aliases.add('Umb.IsProtected');
	return [...aliases].map((alias) => ({ alias }));
}

export class MicroDrillEvent extends Event {
	constructor(public readonly item: any) {
		super('micro-drill', { bubbles: true, composed: true });
	}
}

// Action events that mean a level's children may have changed.
const RELOAD_EVENTS = [
	'request-reload-children-of-entity',
	'request-reload-structure-for-entity',
	'entity-deleted',
	'entity-updated',
];

/**
 * One level of the phone navigator's drill-down: the children of a tree item as a list with big rows.
 * Tap a row to open it, tap its chevron to drill into its children, or use ⋯ for its actions. Rows
 * are loaded with the tree's own repository, so they're the same items core's tree shows.
 */
@customElement('umb-micro-drill')
export class UmbMicroDrillElement extends UmbLitElement {
	@property({ attribute: false }) level?: MicroDrillLevel;
	@property() backLabel = '';
	/** The item whose children you just went up from; its row is marked and scrolled into view. */
	@property({ attribute: false }) cameFrom: string | null = null;
	@property() sectionPathname = '';

	@state() private _items: Array<any> = [];
	@state() private _total = 0;
	@state() private _loading = false;
	@state() private _error = false;
	@state() private _path = window.location.pathname;
	#stopRoute?: () => void;

	#loadedFor?: MicroDrillLevel;

	constructor() {
		super();
		// Reload after create, delete, move, sort... anywhere in the backoffice.
		this.consumeContext(UMB_ACTION_EVENT_CONTEXT, (context) => {
			this.#unlisten();
			this.#actionEvents = context ?? undefined;
			this.#listen();
		});
	}

	#actionEvents?: EventTarget;
	#listening = false;
	#reload = () => this.#load(true);

	#listen() {
		if (this.#listening || !this.#actionEvents || !this.isConnected) return;
		for (const type of RELOAD_EVENTS) this.#actionEvents.addEventListener(type, this.#reload);
		this.#listening = true;
	}

	#unlisten() {
		if (!this.#listening || !this.#actionEvents) return;
		for (const type of RELOAD_EVENTS) this.#actionEvents.removeEventListener(type, this.#reload);
		this.#listening = false;
	}

	protected override updated(changed: Map<PropertyKey, unknown>): void {
		super.updated(changed);
		if (changed.has('_items') && this.cameFrom !== null) {
			this.renderRoot.querySelector('li[data-came-from]')?.scrollIntoView({ block: 'nearest' });
		}
		if (changed.has('level') && this.level !== this.#loadedFor) {
			this.#loadedFor = this.level;
			this._items = [];
			this._total = 0;
			this.#load(true);
		}
	}

	async #load(reset: boolean) {
		const level = this.level;
		if (!level) return;
		this._loading = true;
		this._error = false;
		const skip = reset ? 0 : this._items.length;
		const take = reset ? Math.max(PAGE_SIZE, this._items.length) : PAGE_SIZE;
		const paging = { skip, take };
		const args = { skip, take, paging, foldersOnly: level.foldersOnly ?? false };
		try {
			const { data, error } =
				level.unique === null
					? await level.repository.requestTreeRootItems(args)
					: await level.repository.requestTreeItemsOf({
							...args,
							parent: { unique: level.unique, entityType: level.entityType },
						});
			if (level !== this.level) return; // moved on while loading
			if (error || !data) {
				this._error = true;
				return;
			}
			this._items = reset ? data.items : [...this._items, ...data.items];
			this._total = data.total;
		} catch (e) {
			console.warn('[micro] could not load tree items', e);
			this._error = true;
		} finally {
			this._loading = false;
		}
	}

	override connectedCallback() {
		super.connectedCallback();
		this.#stopRoute = onRouteChange(() => (this._path = window.location.pathname));
		this.#listen();
	}

	override disconnectedCallback() {
		super.disconnectedCallback();
		this.#stopRoute?.();
		this.#unlisten();
	}

	#isActive(entityType: string, unique: string | null) {
		if (unique === null) return false;
		// Workspace URLs can carry more segments after the id (a culture, a view), so match on the id.
		return this._path.includes(`/${entityType}/edit/${unique}`);
	}

	#href(entityType: string, unique: string | null) {
		const sectionName = this.sectionPathname;
		return unique === null
			? UMB_WORKSPACE_PATH_PATTERN.generateAbsolute({ sectionName, entityType })
			: UMB_WORKSPACE_EDIT_PATH_PATTERN.generateAbsolute({ sectionName, entityType, unique });
	}

	#open(entityType: string, unique: string | null) {
		history.pushState(null, '', this.#href(entityType, unique));
	}

	override render() {
		const level = this.level;
		if (!level) return nothing;
		return html`
			<header>
				<button id="up" type="button" @click=${() => this.dispatchEvent(new Event('micro-up', { bubbles: true, composed: true }))}>
					<uui-icon name="icon-navigation-left"></uui-icon>
					<span>${this.backLabel}</span>
				</button>
				<div id="title">
					<button type="button" class="open" @click=${() => this.#open(level.entityType, level.unique)}>
						<umb-icon name=${level.icon ?? 'icon-folder'}></umb-icon>
						<h2>${level.name}</h2>
					</button>
					<umb-entity-actions-table-column-view
						.value=${{ entityType: level.entityType, unique: level.unique, name: level.name }}></umb-entity-actions-table-column-view>
				</div>
			</header>
			${this._loading && this._items.length === 0 ? html`<uui-loader-bar></uui-loader-bar>` : nothing}
			<ul>
				${repeat(
					this._items,
					(item) => `${item.entityType}:${item.unique}`,
					(item) => this.#renderItem(item),
				)}
			</ul>
			${this._error ? html`<p class="note">Couldn't load these items.</p>` : nothing}
			${!this._loading && !this._error && this._items.length === 0 ? html`<p class="note">Nothing here yet.</p>` : nothing}
			${this._items.length < this._total
				? html`<uui-button id="more" look="secondary" label="Load more" @click=${() => this.#load(false)}
						>Load more (${this._total - this._items.length})</uui-button
					>`
				: nothing}
		`;
	}

	#renderItem(item: any) {
		const name = treeItemName(item);
		const disabled = item.noAccess === true;
		return html`<li
			?data-disabled=${disabled}
			?data-draft=${isDraft(item)}
			?data-active=${this.#isActive(item.entityType, item.unique)}
			?data-came-from=${this.cameFrom !== null && item.unique === this.cameFrom}>
			<button type="button" class="open" ?disabled=${disabled} @click=${() => this.#open(item.entityType, item.unique)}>
				<umb-entity-sign-bundle .entityType=${item.entityType} .entityFlags=${itemFlags(item)}>
					<umb-icon name=${treeItemIcon(item)}></umb-icon>
				</umb-entity-sign-bundle>
				<span class="name">${name}</span>
			</button>
			<umb-entity-actions-table-column-view
				.value=${{ entityType: item.entityType, unique: item.unique, name }}></umb-entity-actions-table-column-view>
			${item.hasChildren || opensCollection(item)
				? html`<button
						type="button"
						class="drill"
						aria-label="Show items in ${name}"
						@click=${() =>
							opensCollection(item)
								? history.pushState(null, '', collectionHref(this.sectionPathname, item))
								: this.dispatchEvent(new MicroDrillEvent(item))}>
						<uui-icon name="icon-navigation-right"></uui-icon>
					</button>`
				: html`<span class="drill" aria-hidden="true"></span>`}
		</li>`;
	}

	static override styles = css`
		:host {
			display: flex;
			flex-direction: column;
			height: 100%;
			overflow: auto;
			background: var(--uui-color-surface);
		}

		header {
			position: sticky;
			top: 0;
			z-index: 1;
			background: var(--uui-color-surface);
			border-bottom: 1px solid var(--uui-color-border);
		}
		#up {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-2);
			height: 40px;
			padding: 0 var(--uui-size-space-5);
			border: 0;
			background: none;
			color: var(--uui-color-interactive);
			font: inherit;
			font-weight: 700;
			cursor: pointer;
		}
		#title {
			display: flex;
			align-items: center;
			padding: 0 var(--uui-size-space-3) var(--uui-size-space-3) 0;
		}
		#title .open {
			padding-block: 0;
		}
		h2 {
			margin: 0;
			font-size: 18px;
			font-weight: 900;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		ul {
			list-style: none;
			margin: 0;
			padding: 0;
		}
		li[data-came-from]:not([data-active]) {
			box-shadow: inset 4px 0 0 var(--uui-color-interactive, #1b264f);
		}
		li[data-active] {
			background: var(--uui-color-current, #f5c1bc);
			box-shadow: inset 4px 0 0 var(--uui-color-current-emphasis, #e1938c);
		}
		li {
			display: flex;
			align-items: center;
			min-height: 52px;
			border-bottom: 1px solid var(--uui-color-divider, #f0f0f0);
		}
		li[data-disabled] {
			opacity: 0.5;
		}
		.open {
			flex: 1 1 auto;
			min-width: 0;
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-4);
			padding: var(--uui-size-space-4) var(--uui-size-space-5);
			border: 0;
			background: none;
			color: var(--uui-color-text);
			font: inherit;
			font-size: 15px;
			text-align: start;
			cursor: pointer;
		}
		.open umb-entity-sign-bundle {
			flex: 0 0 auto;
			display: inline-flex;
		}
		.open umb-icon {
			font-size: 18px;
		}
		li[data-draft] .name,
		li[data-draft] umb-icon {
			opacity: 0.6;
		}
		.name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.drill {
			flex: 0 0 48px;
			align-self: stretch;
			display: flex;
			align-items: center;
			justify-content: center;
			border: 0;
			background: none;
			color: var(--uui-color-interactive);
			cursor: pointer;
		}

		.note {
			color: var(--uui-color-text-alt);
			text-align: center;
			padding: var(--uui-size-space-5);
		}
		#more {
			margin: var(--uui-size-space-4) var(--uui-size-space-5);
		}
	`;
}

declare global {
	interface HTMLElementTagNameMap {
		'umb-micro-drill': UmbMicroDrillElement;
	}
}
