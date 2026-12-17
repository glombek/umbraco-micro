import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbConditionConfigBase, UmbExtensionCondition } from '@umbraco-cms/backoffice/extension-api';
import { UmbConditionBase } from '@umbraco-cms/backoffice/extension-registry';
import { onNarrowChange } from '../narrow.js';

export const MICRO_SCREEN_CONDITION_ALIAS = 'Umbraco.Community.Micro.Condition.Screen';

export type MicroScreenConditionConfig = UmbConditionConfigBase<typeof MICRO_SCREEN_CONDITION_ALIAS> & {
	/** "narrow": Micro's layout (under 800px wide, or under 500px tall). "wide": core's layout. */
	match: 'narrow' | 'wide';
};

/** Permits an extension on narrow or wide screens, and re-evaluates as the window is resized. */
export class MicroScreenCondition extends UmbConditionBase<MicroScreenConditionConfig> implements UmbExtensionCondition {
	#off: () => void;

	constructor(host: UmbControllerHost, args: { config: MicroScreenConditionConfig; onChange: (permitted: boolean) => void }) {
		super(host, args);
		this.#off = onNarrowChange((narrow) => {
			this.permitted = narrow === (this.config.match === 'narrow');
		});
	}

	override destroy() {
		this.#off();
		super.destroy();
	}
}

export { MicroScreenCondition as api };

export const narrowOnly = { alias: MICRO_SCREEN_CONDITION_ALIAS, match: 'narrow' } as const;
export const wideOnly = { alias: MICRO_SCREEN_CONDITION_ALIAS, match: 'wide' } as const;
