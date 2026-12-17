import { css, customElement, html, nothing, repeat, state, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UmbExtensionsManifestInitializer } from '@umbraco-cms/backoffice/extension-api';
import { umbExtensionsRegistry } from '@umbraco-cms/backoffice/extension-registry';
import type { ManifestSection } from '@umbraco-cms/backoffice/section';
import { MICRO_SHORT_QUERY, MICRO_WIDE_QUERY, onRouteChange } from '../narrow.js';

/** Sections have no icon in their manifest, so the tab bar picks one by alias. */
const SECTION_ICONS: Record<string, string> = {
	'Umb.Section.Content': 'icon-document',
	'Umb.Section.Media': 'icon-picture',
	'Umb.Section.Library': 'icon-books',
	'Umb.Section.Settings': 'icon-settings',
	'Umb.Section.Members': 'icon-user',
	'Umb.Section.Users': 'icon-users',
	'Umb.Section.Packages': 'icon-box',
	'Umb.Section.Translation': 'icon-globe',
	'Umb.Section.Help': 'icon-help-alt',
};

/** How many sections get their own tab by default; the rest go in the More sheet. */
const VISIBLE_SECTIONS = 3;
/** Most tabs a person can pin: with More, five, as on most phone apps. */
const MAX_PINNED = 4;

/** The sections a person pinned to the tab bar, by alias, kept in this browser. */
const PINNED_KEY = 'umbraco-micro:pinned-sections';

function readPinned(): Array<string> | null {
	try {
		const value = JSON.parse(localStorage.getItem(PINNED_KEY) ?? 'null');
		return Array.isArray(value) ? value.filter((a) => typeof a === 'string') : null;
	} catch {
		return null;
	}
}

/**
 * Bottom navigation for narrow screens. It replaces the top header: the first sections get tabs, and
 * "More" opens a sheet with every section and the header apps (search, help, current user).
 */
@customElement('umb-micro-tab-bar')
export class UmbMicroTabBarElement extends UmbLitElement {
	@state() private _sections: Array<ManifestSection> = [];
	@state() private _activePathname = '';
	@state() private _moreOpen = false;
	/** Aliases pinned in the More sheet, or null for the default (the first sections). */
	@state() private _pinned: Array<string> | null = readPinned();

	/** The last URL visited in each section, so switching back returns there (as the core header does). */
	#lastPathBySection = new Map<string, string>();
	#offRoute?: () => void;

	constructor() {
		super();
		new UmbExtensionsManifestInitializer(this, umbExtensionsRegistry, 'section', null, (sections) => {
			this._sections = sections.map((s) => s.manifest as ManifestSection).filter(Boolean);
		});
	}

	override connectedCallback(): void {
		super.connectedCallback();
		this.#offRoute = onRouteChange(() => this.#readActive());
		this.#readActive();
	}

	override disconnectedCallback(): void {
		super.disconnectedCallback();
		this.#offRoute?.();
	}

	#readActive() {
		const match = window.location.pathname.match(/\/section\/([^/]+)/);
		this._activePathname = match?.[1] ?? '';
		if (this._activePathname) this.#lastPathBySection.set(this._activePathname, window.location.pathname);
	}

	#open(section: ManifestSection) {
		this._moreOpen = false;
		const pathname = section.meta.pathname;
		const stored = this.#lastPathBySection.get(pathname);
		const target =
			pathname === this._activePathname || section.meta.preventUrlRetention || !stored
				? `section/${pathname}`
				: stored;
		history.pushState(null, '', target);
	}

	/** The sections with a tab: the pinned ones that still exist, in pin order, or else the first few. */
	get #tabSections(): Array<ManifestSection> {
		if (this._pinned) {
			const pinned = this._pinned
				.map((alias) => this._sections.find((s) => s.alias === alias))
				.filter((s): s is ManifestSection => !!s);
			if (pinned.length) return pinned;
		}
		return this._sections.slice(0, VISIBLE_SECTIONS);
	}

	#togglePin(section: ManifestSection) {
		let pinned = this.#tabSections.map((s) => s.alias);
		if (pinned.includes(section.alias)) {
			if (pinned.length === 1) return; // keep at least one tab
			pinned = pinned.filter((a) => a !== section.alias);
		} else {
			if (pinned.length >= MAX_PINNED) return; // the button is disabled; unpin one first
			pinned = [...pinned, section.alias];
		}
		this._pinned = pinned;
		try {
			localStorage.setItem(PINNED_KEY, JSON.stringify(pinned));
		} catch {
			// Private browsing: the pins last until the page reloads.
		}
	}

	#renderTab(section: ManifestSection) {
		const active = section.meta.pathname === this._activePathname;
		return html`<button
			type="button"
			class="tab"
			?data-active=${active}
			aria-current=${active ? 'page' : 'false'}
			@click=${() => this.#open(section)}>
			<i class="pill"><uui-icon name=${SECTION_ICONS[section.alias] ?? 'icon-folder'}></uui-icon></i>
			<span>${this.localize.string(section.meta.label || section.name)}</span>
		</button>`;
	}

	override render() {
		const visible = this.#tabSections;
		const moreActive = !visible.some((s) => s.meta.pathname === this._activePathname);
		return html`
			<nav>
				${repeat(
					visible,
					(s) => s.alias,
					(s) => this.#renderTab(s),
				)}
				<button
					type="button"
					class="tab"
					?data-active=${moreActive || this._moreOpen}
					@click=${() => (this._moreOpen = !this._moreOpen)}>
					<i class="pill"><uui-symbol-more aria-hidden="true"></uui-symbol-more></i>
					<span>More</span>
				</button>
			</nav>
			${this._moreOpen ? this.#renderMore() : nothing}
		`;
	}

	#renderMore() {
		return html`
			<div id="backdrop" @click=${() => (this._moreOpen = false)}></div>
			<div id="sheet" role="dialog" aria-label="More">
				<div id="apps">
					<h2>More</h2>
					<umb-extension-slot type="headerApp"></umb-extension-slot>
				</div>
				<ul>
					${repeat(
						this._sections,
						(s) => s.alias,
						(s) => {
							const label = this.localize.string(s.meta.label || s.name);
							const pinned = this.#tabSections.includes(s);
							const full = !pinned && this.#tabSections.length >= MAX_PINNED;
							return html`<li>
								<button
									type="button"
									class="section"
									?data-active=${s.meta.pathname === this._activePathname}
									@click=${() => this.#open(s)}>
									<uui-icon name=${SECTION_ICONS[s.alias] ?? 'icon-folder'}></uui-icon>
									<span>${label}</span>
								</button>
								<button
									type="button"
									class="pin"
									?data-pinned=${pinned}
									aria-pressed=${pinned ? 'true' : 'false'}
									aria-label=${pinned ? `Unpin ${label} from the tab bar` : `Pin ${label} to the tab bar`}
									?disabled=${full}
									title=${pinned
										? 'Pinned to the tab bar'
										: full
											? 'The tab bar is full: unpin a section first'
											: 'Pin to the tab bar'}
									@click=${() => this.#togglePin(s)}>
									<uui-icon name="icon-pushpin"></uui-icon>
								</button>
							</li>`;
						},
					)}
				</ul>
			</div>
		`;
	}

	static override styles = css`
		:host {
			display: block;
			flex: 0 0 auto;
			position: relative;
			z-index: 100;
			background: var(--umb-header-background-color, #1b264f);
			padding-bottom: env(safe-area-inset-bottom, 0px);
			font-family: inherit;
		}

		@media ${unsafeCSS(MICRO_WIDE_QUERY)} {
			:host {
				display: none;
			}
		}
		/* A text field has focus on a touch screen: see typing.ts. */
		:host([micro-typing]) {
			display: none;
		}

		nav {
			display: flex;
			height: var(--micro-tab-bar-height, 56px);
		}
		@media ${unsafeCSS(MICRO_SHORT_QUERY)} {
			.tab span {
				display: none;
			}
		}

		/* As a phone's own tab bar: icon over label, anchored near the top, with a soft pill behind the
		   current tab's icon rather than a marker on the bar's edge. */
		.tab {
			flex: 1 1 0;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: flex-start;
			gap: 2px;
			min-width: 0;
			padding: 6px 2px 0;
			border: 0;
			background: none;
			color: rgba(255, 255, 255, 0.7);
			font: inherit;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.01em;
			cursor: pointer;
			-webkit-tap-highlight-color: transparent;
		}
		@media ${unsafeCSS(MICRO_SHORT_QUERY)} {
			.tab {
				justify-content: center;
				padding-top: 0;
			}
		}
		.pill {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 56px;
			max-width: 100%;
			height: 28px;
			border-radius: 14px;
			font-style: normal;
			transition: background-color 120ms ease-out;
		}
		.tab uui-icon,
		.tab uui-symbol-more {
			font-size: 20px;
		}
		/* The core "more" ellipsis, in the same box as the section icons (uui-icon is 1.125em square). */
		.tab uui-symbol-more {
			width: 1.125em;
			height: 1.125em;
		}
		.tab span {
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			line-height: 14px;
		}
		.tab[data-active] {
			color: #fff;
		}
		.tab[data-active] .pill {
			background: rgba(255, 255, 255, 0.16);
		}
		.tab:active .pill {
			background: rgba(255, 255, 255, 0.24);
		}

		#backdrop {
			position: fixed;
			inset: 0;
			bottom: calc(var(--micro-tab-bar-height, 56px) + env(safe-area-inset-bottom, 0px));
			background: rgba(0, 0, 0, 0.4);
		}

		#sheet {
			position: absolute;
			left: 0;
			right: 0;
			bottom: 100%;
			max-height: 70vh;
			overflow: auto;
			background: var(--uui-color-surface);
			border-radius: 12px 12px 0 0;
			box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.2);
		}

		#apps {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-3);
			padding: var(--uui-size-space-3) var(--uui-size-space-5);
			background: var(--umb-header-background-color, #1b264f);
			color: #fff;
			border-radius: 12px 12px 0 0;
		}
		#apps h2 {
			margin: 0;
			font-size: 16px;
			font-weight: 700;
		}
		#apps umb-extension-slot {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-2);
			margin-left: auto;
		}

		ul {
			list-style: none;
			margin: 0;
			padding: var(--uui-size-space-2) 0;
		}
		li {
			display: flex;
			align-items: stretch;
		}
		li + li {
			border-top: 1px solid var(--uui-color-divider, #f0f0f0);
		}
		li[data-active] {
			background: var(--uui-color-surface-alt);
		}
		li .pin {
			flex: 0 0 52px;
			width: 52px;
			justify-content: center;
			padding: 0;
			color: var(--uui-color-disabled-contrast, #a1a1a1);
			opacity: 0.6;
		}
		li .pin:disabled {
			opacity: 0.25;
			cursor: default;
		}
		li .pin[data-pinned] {
			color: var(--uui-color-interactive-emphasis);
			opacity: 1;
		}
		li button {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-4);
			width: 100%;
			padding: var(--uui-size-space-4) var(--uui-size-space-5);
			border: 0;
			background: none;
			color: var(--uui-color-text);
			font: inherit;
			font-size: 15px;
			text-align: start;
			cursor: pointer;
		}
		li button[data-active] {
			color: var(--uui-color-interactive-emphasis);
			font-weight: 700;
		}
		li uui-icon {
			font-size: 18px;
		}
	`;
}

declare global {
	interface HTMLElementTagNameMap {
		'umb-micro-tab-bar': UmbMicroTabBarElement;
	}
}
