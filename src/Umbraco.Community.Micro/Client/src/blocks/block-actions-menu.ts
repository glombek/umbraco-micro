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

/**
 * On a phone, a block list row's actions (settings, expose, copy, delete) take a third of the row. Micro
 * hides them behind a … button that opens them as a menu along the bottom of the screen, like the …
 * menus elsewhere. In sort mode the row shows move buttons instead (block-sort-buttons.ts).
 */
export function installBlockActionsMenu() {
	customElements.whenDefined('umb-block-list-entry').then(() => {
		const proto = (customElements.get('umb-block-list-entry') as any)?.prototype;
		if (!proto || typeof proto.render !== 'function') return;
		const render = proto.render;
		proto.render = function (this: any) {
			const block = render.call(this);
			if (this._isSortMode || !microNarrow.matches || !this._showActions) return block;
			const items: Array<MenuItem> = this.__microMenuItems ?? [];
			const onToggle = (event: ToggleEvent) => {
				this.__microMenuItems = event.newState === 'open' ? readActions(this) : [];
				this.requestUpdate();
			};
			const choose = (item: MenuItem) => {
				(this.shadowRoot?.querySelector('#micro-block-menu') as any)?.hidePopover?.();
				item.run();
			};
			return html`<div class="micro-block-row">
				${block}
				<uui-button
					id="micro-block-more"
					compact
					label="Actions for ${this._name ?? 'block'}"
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
				</uui-popover-container>
			</div>`;
		};
	});

	patchElementStyles(
		'umb-block-list-entry',
		css`
			@media ${unsafeCSS(MICRO_NARROW_QUERY)} {
				.micro-block-row {
					display: flex;
					align-items: center;
					gap: var(--uui-size-space-1);
				}
				.micro-block-row > .umb-block-list__block {
					display: block;
					flex: 1;
					min-width: 0;
				}
				/* The bar stays in the page for the menu to click, out of sight. */
				.micro-block-row #actions {
					display: none !important;
				}
				#micro-block-more {
					flex: none;
					--uui-button-height: 44px;
					width: 40px;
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
				}
			}
		`,
	);
}
