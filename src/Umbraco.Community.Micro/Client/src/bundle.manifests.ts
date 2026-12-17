import { umbExtensionsRegistry } from '@umbraco-cms/backoffice/extension-registry';
import { adoptDefaultSections } from './shell/adopt-sections.js';

// Runs as soon as the bundle loads, before the backoffice renders its first section, so the
// core layout never flashes on a phone. (Entry points run later.)
adoptDefaultSections(umbExtensionsRegistry);

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'backofficeEntryPoint',
		alias: 'Umbraco.Community.Micro.EntryPoint',
		name: 'Umbraco Micro Entry Point',
		js: () => import('./entrypoint.js'),
	},
];
