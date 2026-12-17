import type { UmbEntryPointOnInit } from '@umbraco-cms/backoffice/extension-api';
import { installShell } from './shell/install-shell.js';
import { installModalStack } from './modals/modal-stack.js';

export const onInit: UmbEntryPointOnInit = (host) => {
	installShell(host);
	installModalStack(host);
};
