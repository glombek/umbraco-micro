import { css, html, nothing, repeat, unsafeCSS } from '@umbraco-cms/backoffice/external/lit';
import { MICRO_NARROW_QUERY, microNarrow } from '../narrow.js';
import { patchElementStyles } from '../styles/patch-element-styles.js';

interface MenuItem {
	label: string;
	icon: string | null;
	run: () => void;
}

/** The block's own action buttons, which stay in the page (hidden) for the menu to click. */
function readActions(entry: any): Array<MenuItem> {
	const bar = entry.shadowRoot?.querySelector('#actions');
	const root: ParentNode | null = bar?.shadowRoot ?? bar ?? null;
	if (!root) return [];
	const buttons = [...root.querySelectorAll('umb-block-action')]
		.map((action) => action.shadowRoot?.querySelector('uui-button') ?? action.querySelector('uui-button'))
		.filter(Boolean) as Array<any>;
	return buttons.map((button: any) => ({
		label: button.label ?? button.getAttribute('label') ?? '',
		icon: button.querySelector('uui-icon, umb-icon')?.getAttribute('name') ?? null,
		// A link (Settings) needs its inner anchor clicked; the host's click doesn't follow it.
		run: () => (button.shadowRoot?.querySelector('a, button') ?? button).click(),
	}));
}

/** The block entry elements Micro gives a … menu: a block list row puts it at the card's right end, the others in the corner where core's action bar was. */
const ENTRIES: Array<{ tag: string; beside: boolean }> = [
	{ tag: 'umb-block-list-entry', beside: true },
	{ tag: 'umb-block-grid-entry', beside: false },
	{ tag: 'umb-block-single-entry', beside: false },
	{ tag: 'umb-rte-block', beside: false },
];

/**
 * On a phone, a block's actions (settings, expose, copy, delete and whatever packages add) take a third of a
 * block list row, or cover the block in a block grid, a single block or a rich text editor. Micro hides them
 * behind a … button that opens them as a menu along the bottom of the screen, like the … menus elsewhere.
 * In sort mode, block list and block grid rows show move buttons instead (block-sort-buttons.ts).
 *
 * Each entry's render, `_isSortMode`, `_showActions`, `_name` and its `#actions` bar are what Micro relies on;
 * an entry that doesn't have them keeps core's action bar.
 */
export function installBlockActionsMenu() {
	for (const { tag, beside } of ENTRIES) {
		customElements.whenDefined(tag).then(() => {
			const proto = (customElements.get(tag) as any)?.prototype;
			if (!proto || typeof proto.render !== 'function') return;
			const render = proto.render;
			proto.render = function (this: any) {
				const block = render.call(this);
				if (block === nothing || this._isSortMode || !microNarrow.matches || !this._showActions) return block;
				const more = renderMenu(this);
				return beside ? html`<div class="micro-block-row">${block}${more}</div>` : html`${block}${more}`;
			};
		});
		patchElementStyles(tag, beside ? besideStyles : cornerStyles);
		patchElementStyles(tag, menuStyles);
	}
	patchElementStyles('umb-ref-list-block', cardRoom);
}

/** The … button and its menu, filled from the block's own action bar each time it opens. */
function renderMenu(entry: any) {
	const items: Array<MenuItem> = entry.__microMenuItems ?? [];
	const onToggle = (event: ToggleEvent) => {
		entry.__microMenuItems = event.newState === 'open' ? readActions(entry) : [];
		entry.requestUpdate();
	};
	const choose = (item: MenuItem) => {
		(entry.shadowRoot?.querySelector('#micro-block-menu') as any)?.hidePopover?.();
		item.run();
	};
	return html`<uui-button
			id="micro-block-more"
			compact
			label="Actions for ${entry._name ?? 'block'}"
			popovertarget="micro-block-menu">
			<uui-symbol-more></uui-symbol-more>
		</uui-button>
		<uui-popover-container id="micro-block-menu" placement="bottom-end" @toggle=${onToggle}>
			<div class="micro-menu">
				${items.length
					? repeat(
							items,
							(item) => item.label,
							(item) =>
								html`<uui-menu-item label=${item.label} @click=${() => choose(item)}>
									${item.icon ? html`<umb-icon slot="icon" name=${item.icon}></umb-icon>` : nothing}
								</uui-menu-item>`,
						)
					: nothing}
			</div>
		</uui-popover-container>`;
}

/** A block list row: the … button inside the block's card, at its right end, as a row's trailing control. */
const besideStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		.micro-block-row {
			position: relative;
		}
		.micro-block-row > .umb-block-list__block {
			display: block;
		}
		#micro-block-more {
			position: absolute;
			/* Centred in a one or two line card, near the top of a taller one (an inline editor). */
			top: min(7px, calc(50% - 22px));
			right: 4px;
			z-index: 2;
			--uui-button-height: 44px;
			width: 44px;
			--uui-button-border-radius: var(--uui-border-radius);
		}
	}
`;

/** Room in the block list's card for the … button laid over its right end (besideStyles). */
const cardRoom = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		:host {
			display: block;
		}
		uui-ref-node {
			box-sizing: border-box;
			width: 100%;
			padding-right: 48px;
		}
	}
`;

/** Block grid, single and rich text blocks: the … button in the block's top right corner, over the block, as core's action bar. */
const cornerStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		#micro-block-more {
			position: absolute;
			top: var(--uui-size-2);
			right: var(--uui-size-2);
			z-index: 2;
			--uui-button-height: 36px;
			width: 36px;
			--uui-button-background-color: var(--uui-color-surface);
			--uui-button-border-radius: var(--uui-border-radius);
		}
	}
`;

const menuStyles = css`
	@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
		/* The bar stays in the page for the menu to click, out of sight. */
		#actions {
			display: none !important;
		}
		/* A sheet along the bottom, above the tab bar, as Micro's other … menus. */
		#micro-block-menu {
			position: fixed !important;
			inset: auto var(--uui-size-space-3)
				calc(var(--micro-tab-bar-height, 56px) + env(safe-area-inset-bottom, 0px) + var(--uui-size-space-3))
				var(--uui-size-space-3) !important;
			width: auto !important;
			transform: none !important;
			margin: 0 !important;
		}
		.micro-menu {
			background: var(--uui-color-surface);
			border-radius: var(--uui-border-radius-3, 9px);
			box-shadow: var(--uui-shadow-depth-3);
			padding: var(--uui-size-space-2) 0;
			max-height: 70dvh;
			overflow-y: auto;
			white-space: normal;
		}
	}
`;
