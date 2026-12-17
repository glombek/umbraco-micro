import type { UmbEntryPointOnInit } from '@umbraco-cms/backoffice/extension-api';
import { installShell } from './shell/install-shell.js';
import { installModalStack } from './modals/modal-stack.js';
import { patchCoreStyles } from './styles/core-patches.js';

export const onInit: UmbEntryPointOnInit = (host) => {
	installShell(host);
	installModalStack(host);
	patchCoreStyles();
};
