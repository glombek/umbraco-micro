import { UmbDefaultSectionElement } from '@umbraco-cms/backoffice/section';
import { css, customElement, html, nothing, repeat, state } from '@umbraco-cms/backoffice/external/lit';
import { onNarrowChange, onRouteChange } from '../narrow.js';

/**
 * The default section element, with a one-pane layout on narrow screens.
 *
 * Wide: exactly core's split panel (super.render()).
 * Narrow: the section's sidebar apps (menus, trees) fill the screen as a navigator. Opening anything
 * (a tree item, a dashboard) swaps to the editor, full width, with a back bar to return to the navigator.
 * While the navigator shows, a rail on the right edge returns to the last open editor.
 */
@customElement('umb-micro-section')
export class UmbMicroSectionElement extends UmbDefaultSectionElement {
	@state() private _narrow = false;
	/** The path inside the section, e.g. "workspace/document/edit/<id>"; "" at the section root. */
	@state() private _subPath = '';
	/** The last path inside the section, to return to from the rail. */
	@state() private _lastSubPath = '';
	/** Show the section's dashboards although the URL is at the section root. */
	@state() private _showDashboards = false;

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
		this._subPath = rest;
		if (rest) {
			this._lastSubPath = rest;
		}
	}

	#go(subPath: string) {
		const url = `section/${this.#sectionPathname}${subPath ? '/' + subPath : ''}`;
		history.pushState(null, '', url);
	}

	#onBack() {
		this._showDashboards = false;
		if (this._subPath) this.#go('');
	}

	#onResume() {
		if (this._lastSubPath) this.#go(this._lastSubPath);
	}

	override render() {
		if (!this._narrow) return super.render();

		const apps: Array<any> = (this as any)._sidebarApps ?? [];
		const routes = (this as any)._routes;
		const hasNavigator = apps.length > 0;
		const showEditor = !hasNavigator || this._showDashboards || this._subPath !== '';
		const label = this.localize.string((this as any).manifest?.meta?.label ?? '');

		return html`
			<div id="micro" class=${showEditor ? 'editor' : 'navigator'} ?data-rail=${!!this._lastSubPath}>
				${hasNavigator
					? html`
							<div id="navigator">
								<button id="dashboards" type="button" @click=${() => (this._showDashboards = true)}>
									<uui-icon name="icon-dashboard"></uui-icon>
									<span>Dashboards</span>
									<uui-icon name="icon-navigation-right"></uui-icon>
								</button>
								<umb-section-sidebar>
									${repeat(
										apps,
										(app) => app.alias,
										(app) => app.component,
									)}
								</umb-section-sidebar>
								${this._lastSubPath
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
									<span>${label}</span>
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
			}

			#micro[data-rail] #navigator {
				padding-right: 22px;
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
				box-shadow: -2px 0 6px rgba(0, 0, 0, 0.06);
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
