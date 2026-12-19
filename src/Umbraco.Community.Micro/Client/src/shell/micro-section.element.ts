import { UmbDefaultSectionElement } from '@umbraco-cms/backoffice/section';
import { css, customElement, html, nothing, repeat, state } from '@umbraco-cms/backoffice/external/lit';
import { UMB_TREE_CONTEXT } from '@umbraco-cms/backoffice/tree';
import { onNarrowChange, onRouteChange } from '../narrow.js';
import {
	collectionHref,
	MicroDrillEvent,
	opensCollection,
	treeItemIcon,
	treeItemName,
	type MicroDrillLevel,
} from './micro-drill.element.js';
import './micro-drill.element.js';

/**
 * The default section element, with a one-pane layout on narrow screens.
 *
 * Wide: exactly core's split panel (super.render()).
 * Narrow: the section's sidebar apps (menus, trees) fill the screen as a navigator. Opening anything
 * (a tree item, a dashboard) swaps to the editor, full width, with a back bar. Back shows the
 * navigator again without leaving the page, so the editor keeps its state and a rail on the right
 * edge returns to it. Some sections redirect their root to a view (Media goes to its collection), so
 * back can't simply navigate to the root.
 */
@customElement('umb-micro-section')
export class UmbMicroSectionElement extends UmbDefaultSectionElement {
	@state() private _narrow = false;
	/** The path inside the section, e.g. "workspace/document/edit/<id>"; "" at the section root. */
	@state() private _subPath = '';
	/** Show the navigator although the URL points at something inside the section. */
	@state() private _showNavigator = false;
	/** Show the section's dashboards although the URL is at the section root. */
	@state() private _showDashboards = false;
	/** The drill-down: the tree items opened from the navigator, outermost first. */
	@state() private _drill: Array<MicroDrillLevel> = [];
	/** The level you just went up from, so its row is marked on the level above. */
	@state() private _cameFrom: string | null = null;

	#cleanups: Array<() => void> = [];

	override connectedCallback(): void {
		super.connectedCallback();
		this.#cleanups.push(
			onNarrowChange((narrow) => (this._narrow = narrow)),
			onRouteChange(() => this.#readPath()),
		);
		this.#readPath();
	}

	override disconnectedCallback(): void {
		super.disconnectedCallback();
		this.#cleanups.forEach((c) => c());
		this.#cleanups = [];
	}

	get #sectionPathname(): string {
		return (this as any).manifest?.meta?.pathname ?? '';
	}

	#readPath() {
		const marker = `/section/${this.#sectionPathname}`;
		const path = window.location.pathname;
		const at = path.indexOf(marker);
		if (at === -1) return;
		const rest = path.slice(at + marker.length).replace(/^\/+|\/+$/g, '');
		if (rest !== this._subPath) {
			// Anything that moves the URL (a tree item, the browser's back button) shows what it opened.
			this._showNavigator = false;
		}
		this._subPath = rest;
	}

	#go(subPath: string) {
		const url = `section/${this.#sectionPathname}${subPath ? '/' + subPath : ''}`;
		history.pushState(null, '', url);
	}

	#onBack() {
		this._showDashboards = false;
		this._showNavigator = true;
	}

	#onResume() {
		this._showNavigator = false;
	}

	#onDashboards() {
		this._showDashboards = true;
		this._showNavigator = false;
		if (this._subPath) this.#go('');
	}

	/**
	 * On a phone, a tree item's expand chevron opens its children as a new screen instead of nesting them.
	 * The chevron's click is caught on the way down (capture), before the tree item sees it.
	 */
	#onNavigatorCapture = {
		capture: true,
		handleEvent: (e: Event) => {
			const path = e.composedPath();
			const caret = path.findIndex((el) => el instanceof HTMLElement && el.id === 'caret-button');
			if (caret === -1) return;
			const host = path.slice(caret).find((el) => el instanceof HTMLElement && (el as any)._item) as any;
			if (!host?.getContext) return;
			e.stopPropagation();
			e.preventDefault();
			if (opensCollection(host._item)) history.pushState(null, '', collectionHref(this.#sectionPathname, host._item));
			else this.#drillInto(host);
		},
	};

	async #drillInto(treeItemElement: any) {
		const item = treeItemElement._item;
		const tree: any = await treeItemElement.getContext(UMB_TREE_CONTEXT).catch(() => undefined);
		const repository = tree?.getRepository?.();
		if (!repository) {
			console.warn('[micro] no tree repository for', item?.entityType);
			return;
		}
		let foldersOnly = false;
		tree.foldersOnly?.subscribe?.((v: boolean) => (foldersOnly = !!v))?.unsubscribe?.();
		this._drill = [
			{
				entityType: item.entityType,
				unique: item.unique ?? null,
				name: treeItemElement._label || treeItemName(item),
				icon: treeItemIcon(item),
				repository,
				foldersOnly,
			},
		];
	}

	#onDrill(e: MicroDrillEvent) {
		const top = this._drill[this._drill.length - 1];
		if (!top) return;
		const item = e.item;
		this._drill = [
			...this._drill,
			{
				entityType: item.entityType,
				unique: item.unique,
				name: treeItemName(item),
				icon: treeItemIcon(item),
				repository: top.repository,
				foldersOnly: top.foldersOnly,
			},
		];
	}

	#onUp() {
		this._cameFrom = this._drill[this._drill.length - 1]?.unique ?? null;
		this._drill = this._drill.slice(0, -1);
	}

	/** Tapping the item that is already open doesn't move the URL; show its editor anyway. */
	#onNavigatorClick(e: Event) {
		const item = e.composedPath().find((el) => el instanceof HTMLElement && el.hasAttribute('href'));
		if (!item) return;
		const before = window.location.pathname;
		setTimeout(() => {
			if (window.location.pathname === before) this._showNavigator = false;
		}, 300);
	}

	override render() {
		if (!this._narrow) return super.render();

		const apps: Array<any> = (this as any)._sidebarApps ?? [];
		const routes = (this as any)._routes;
		const hasNavigator = apps.length > 0;
		const hasEditor = this._showDashboards || this._subPath !== '';
		const showEditor = !hasNavigator || (hasEditor && !this._showNavigator);
		const label = this.localize.string((this as any).manifest?.meta?.label ?? '');

		return html`
			<div id="micro" class=${showEditor ? 'editor' : 'navigator'} ?data-rail=${hasEditor}>
				${hasNavigator
					? html`
							<div id="navigator" ?data-drilling=${this._drill.length > 0} @click=${this.#onNavigatorClick}>
								<button id="dashboards" type="button" @click=${this.#onDashboards}>
									<uui-icon name="icon-dashboard"></uui-icon>
									<span>Dashboards</span>
									<uui-icon name="icon-navigation-right"></uui-icon>
								</button>
								<umb-section-sidebar @click=${this.#onNavigatorCapture}>
									${repeat(
										apps,
										(app) => app.alias,
										(app) => app.component,
									)}
								</umb-section-sidebar>
								${this.#renderDrill(label)}
								${hasEditor
									? html`<button id="rail" type="button" title="Back to the open editor" @click=${this.#onResume}>
											<uui-icon name="icon-navigation-left"></uui-icon>
										</button>`
									: nothing}
							</div>
						`
					: nothing}
				<div id="editor">
					${hasNavigator
						? html`<div id="bar">
								<button id="back" type="button" @click=${this.#onBack}>
									<uui-icon name="icon-navigation-left"></uui-icon>
									<span>${this._drill[this._drill.length - 1]?.name ?? label}</span>
								</button>
							</div>`
						: nothing}
					<umb-section-main>
						${routes && routes.length > 0
							? html`<umb-router-slot id="router-slot" .routes=${routes}></umb-router-slot>`
							: nothing}
						<slot></slot>
					</umb-section-main>
				</div>
			</div>
		`;
	}

	#renderDrill(sectionLabel: string) {
		if (this._drill.length === 0) return nothing;
		const top = this._drill[this._drill.length - 1];
		const parent = this._drill[this._drill.length - 2];
		return html`<umb-micro-drill
			id="drill"
			.level=${top}
			.cameFrom=${this._cameFrom}
			.backLabel=${parent?.name ?? sectionLabel}
			.sectionPathname=${this.#sectionPathname}
			@micro-drill=${this.#onDrill}
			@micro-up=${this.#onUp}></umb-micro-drill>`;
	}

	static override styles = [
		...(UmbDefaultSectionElement.styles as any),
		css`
			#micro {
				position: relative;
				display: flex;
				flex: 1 1 auto;
				width: 100%;
				height: 100%;
				min-width: 0;
				overflow: hidden;
			}

			#navigator,
			#editor {
				position: absolute;
				inset: 0;
				display: flex;
				flex-direction: column;
				min-width: 0;
			}

			/* Keep both panes alive so trees keep their state and the editor keeps its route. */
			#micro.navigator #editor,
			#micro.editor #navigator {
				visibility: hidden;
				pointer-events: none;
			}

			#navigator {
				background: var(--uui-color-surface);
			}

			umb-section-sidebar {
				flex: 1 1 auto;
				min-height: 0;
				width: 100%;
				border-right: 0;
				--umb-section-sidebar-width: 100%;
				/* Read by the patched tree rows (core-patches): a line between rows, icons lined up with the headings. */
				--micro-row-divider: 1px solid var(--uui-color-divider, #f0f0f0);
				--micro-row-inset: var(--uui-size-space-5);
			}

			#micro[data-rail] #navigator {
				padding-right: 22px;
			}

			#drill {
				position: absolute;
				inset: 0;
				z-index: 20;
			}
			#navigator[data-drilling] umb-section-sidebar,
			#navigator[data-drilling] #dashboards {
				visibility: hidden;
			}
			#micro[data-rail] #drill {
				right: 22px;
			}

			#dashboards {
				display: flex;
				align-items: center;
				gap: var(--uui-size-space-3);
				padding: var(--uui-size-space-4) var(--uui-size-space-5);
				border: 0;
				border-bottom: 1px solid var(--uui-color-border);
				background: var(--uui-color-surface);
				color: var(--uui-color-text);
				font: inherit;
				font-weight: 700;
				text-align: start;
				cursor: pointer;
			}
			#dashboards span {
				flex: 1 1 auto;
			}

			#rail {
				position: absolute;
				top: 0;
				bottom: 0;
				right: 0;
				width: 22px;
				display: flex;
				align-items: center;
				justify-content: center;
				border: 0;
				border-left: 1px solid var(--uui-color-border);
				background: var(--uui-color-background);
				color: var(--uui-color-interactive);
				cursor: pointer;
				padding: 0;
				z-index: 11;
			}

			#bar {
				flex: 0 0 auto;
				display: flex;
				align-items: center;
				height: 40px;
				padding: 0 var(--uui-size-space-2);
				background: var(--uui-color-surface);
				border-bottom: 1px solid var(--uui-color-border);
			}
			#back {
				display: flex;
				align-items: center;
				gap: var(--uui-size-space-2);
				height: 100%;
				padding: 0 var(--uui-size-space-3);
				border: 0;
				background: none;
				color: var(--uui-color-interactive);
				font: inherit;
				font-weight: 700;
				cursor: pointer;
			}

			#editor umb-section-main {
				flex: 1 1 auto;
				min-height: 0;
				width: 100%;
			}
		`,
	];
}

declare global {
	interface HTMLElementTagNameMap {
		'umb-micro-section': UmbMicroSectionElement;
	}
}
export default UmbMicroSectionElement;
