import type { UmbEntryPointOnInit } from '@umbraco-cms/backoffice/extension-api';
import { installShell } from './shell/install-shell.js';
import { installModalStack } from './modals/modal-stack.js';
import { patchCoreStyles } from './styles/core-patches.js';
import { installWebApp } from './web-app/install-web-app.js';
import { installTableCards } from './tables/table-cards.js';
import { installCodeEditorMinimap } from './code-editor/code-editor-minimap.js';
import { installEmptyFooter } from './footer/empty-footer.js';
import { installBlockSortButtons } from './blocks/block-sort-buttons.js';
import { installBlockActionsMenu } from './blocks/block-actions-menu.js';
import { installCardViewFirst } from './collections/card-view-first.js';

export const onInit: UmbEntryPointOnInit = (host) => {
	installShell(host);
	installModalStack(host);
	patchCoreStyles();
	installWebApp();
	installTableCards();
	installCodeEditorMinimap();
	installEmptyFooter();
	installBlockSortButtons();
	installBlockActionsMenu();
	installCardViewFirst();
};
