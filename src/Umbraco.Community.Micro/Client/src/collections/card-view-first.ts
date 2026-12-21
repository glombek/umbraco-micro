import { UmbDefaultCollectionContext } from '@umbraco-cms/backoffice/collection';
import { microNarrow } from '../narrow.js';

/** The interaction memory entry core's view manager keeps the chosen view in. */
const CURRENT_VIEW_MEMORY = 'UmbCollectionCurrentView';

/** Core's card views are of the `card` kind or use the grid icon (media, users). */
const isCardView = (view: any) => view?.kind === 'card' || view?.meta?.icon === 'icon-grid';

/**
 * On a phone, a collection opens in its card view when it has one, as cards fit a narrow screen better than
 * a table's rows. A view the person chose (core remembers it) still wins.
 *
 * Core lands on a view by calling its view manager's `setCurrentView` before any view is current. Micro
 * wraps that call on each collection's manager, from `_configure`, which runs before the views are set up.
 */
export function installCardViewFirst() {
	const proto = UmbDefaultCollectionContext.prototype as any;
	const configure = proto._configure;
	if (typeof configure !== 'function') return;
	proto._configure = function (this: any, ...args: Array<unknown>) {
		const manager = this.view;
		if (manager && !manager.__microCardViewFirst && typeof manager.setCurrentView === 'function') {
			manager.__microCardViewFirst = true;
			const setCurrentView = manager.setCurrentView;
			manager.setCurrentView = (view: any) => {
				if (microNarrow.matches && !manager.getCurrentView?.() && !isCardView(view)) {
					const remembered = this.interactionMemory?.getMemory?.(CURRENT_VIEW_MEMORY)?.value?.alias;
					if (remembered !== view?.alias) {
						let views: Array<any> = [];
						manager.views?.subscribe((value: Array<any>) => (views = value)).unsubscribe();
						view = views.find(isCardView) ?? view;
					}
				}
				return setCurrentView.call(manager, view);
			};
		}
		return configure.apply(this, args);
	};
}
