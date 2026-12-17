import type { UmbExtensionRegistry } from '@umbraco-cms/backoffice/extension-api';

const microSectionElement = () => import('./micro-section.element.js');

/**
 * Core sections (Content, Media, Settings, ...) don't name an element: the backoffice falls back to
 * <umb-section-default>. We re-register each such section with the Micro element, which renders
 * core's layout above 800px and the Micro layout below. Sections that bring their own element are
 * left alone. Sections registered later (by other packages) are picked up as they arrive.
 */
export function adoptDefaultSections(registry: UmbExtensionRegistry<any>) {
	const adopted = new Set<string>();
	registry.byType('section').subscribe((sections: Array<any>) => {
		for (const section of sections) {
			if (adopted.has(section.alias)) continue;
			if (section.element || section.elementName || section.js) continue;
			adopted.add(section.alias);
			registry.unregister(section.alias);
			registry.register({ ...section, element: microSectionElement });
		}
	});
}
