import { umbExtensionsRegistry } from '@umbraco-cms/backoffice/extension-registry';
import { adoptDefaultSections } from './shell/adopt-sections.js';
import { MICRO_SCREEN_CONDITION_ALIAS, narrowOnly, wideOnly } from './conditions/screen.condition.js';

// Runs as soon as the bundle loads, before the backoffice renders its first section, so the
// core layout never flashes on a phone. (Entry points run later.)
adoptDefaultSections(umbExtensionsRegistry);

// Core views that Micro replaces in place on narrow screens. Core keeps them on wide screens.
// The block Edit action is dropped too: on a phone, tapping the block opens the same editor, and block
// rows need the room.
const REPLACED_ON_NARROW = [
	'Umb.WorkspaceView.LogViewer.Search',
	'Umb.CollectionView.SearchIndex.Table',
	'Umb.BlockAction.EditContent',
];
for (const alias of REPLACED_ON_NARROW) {
	umbExtensionsRegistry.appendCondition(alias, wideOnly as any);
}

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'condition',
		alias: MICRO_SCREEN_CONDITION_ALIAS,
		name: 'Umbraco Micro Screen Condition',
		api: () => import('./conditions/screen.condition.js'),
	},
	{
		type: 'backofficeEntryPoint',
		alias: 'Umbraco.Community.Micro.EntryPoint',
		name: 'Umbraco Micro Entry Point',
		js: () => import('./entrypoint.js'),
	},
	// Settings > Advanced > Log Viewer > Search, as a list of cards.
	{
		type: 'workspaceView',
		alias: 'Umbraco.Community.Micro.WorkspaceView.LogViewer.Search',
		name: 'Umbraco Micro Log Viewer Search',
		element: () => import('./log-viewer/log-search-view.element.js'),
		weight: 200,
		meta: { label: '#general_search', pathname: 'search', icon: 'icon-search' },
		conditions: [{ alias: 'Umb.Condition.WorkspaceAlias', match: 'Umb.Workspace.LogViewer' }, narrowOnly as any],
	},
	// Settings > Advanced > Search, as a list of index cards with their rebuild actions.
	{
		type: 'collectionView',
		alias: 'Umbraco.Community.Micro.CollectionView.SearchIndex.List',
		name: 'Umbraco Micro Search Indexes',
		element: () => import('./search/index-list-view.element.js'),
		meta: { label: '#searchManagement_treeHeader', icon: 'icon-search', pathName: 'table' },
		conditions: [{ alias: 'Umb.Condition.CollectionAlias', match: 'Umb.Collection.SearchIndex' }, narrowOnly as any],
	},
];
