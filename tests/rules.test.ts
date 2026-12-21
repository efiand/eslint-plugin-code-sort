import { describe, expect, it } from 'vitest';

import plugin from '../src/plugin.js';
import { createSvelteSortAttributesConfig } from '../src/svelte-sort-attributes.js';

describe('eslint-plugin-code-sort', () => {
	it('exposes svelte/vue sorting rules', () => {
		expect(plugin.rules?.['script-order']).toBeDefined();
		expect(plugin.rules?.['script-setup-order']).toBeDefined();
		expect(plugin.rules?.['template-attributes-order']).toBeDefined();
	});

	it('exposes plain-module sorting and hygiene rules', () => {
		expect(plugin.rules?.['module-order']).toBeDefined();
		expect(plugin.rules?.['declaration-spacing']).toBeDefined();
		expect(plugin.rules?.['button-explicit-type']).toBeDefined();
		expect(plugin.rules?.['dom-ref-null']).toBeDefined();
		expect(plugin.rules?.['no-irregular-whitespace-text']).toBeDefined();
	});

	it('createSvelteSortAttributesConfig emits svelte/sort-attributes', () => {
		const config = createSvelteSortAttributesConfig();
		expect(Boolean(config.rules && 'svelte/sort-attributes' in config.rules)).toBe(true);
	});
});
