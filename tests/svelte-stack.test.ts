import { describe, expect, it } from 'vitest';

import { createSvelteEslintStack } from '../src/svelte-stack.js';

describe('createSvelteEslintStack', () => {
	it('registers code-sort/svelte plugins and emits a svelte/sort-attributes rule', () => {
		const stack = createSvelteEslintStack({ isCI: true });
		const hasPlugins = stack.some(
			(entry) => entry.plugins && 'code-sort' in entry.plugins && 'svelte' in entry.plugins,
		);
		expect(hasPlugins).toBe(true);
		const hasSortAttributes = stack.some((entry) => entry.rules && 'svelte/sort-attributes' in entry.rules);
		expect(hasSortAttributes).toBe(true);
	});

	it('enables code-sort/script-order with the svelte-runes ladder', () => {
		const stack = createSvelteEslintStack({ isCI: true });
		const block = stack.find((entry) => entry.rules && 'code-sort/script-order' in entry.rules);
		const entry = block?.rules?.['code-sort/script-order'];
		expect(Array.isArray(entry) ? entry[0] : entry).toBe('error');
		// The ladder arrives as a flat rule option: the rule reads nothing but its own options.
		expect(Array.isArray(entry) ? entry[1] : undefined).toEqual({
			scriptRanks: 'svelte-runes',
		});
	});

	it('references the hygiene rule under the namespace that implements it', () => {
		const stack = createSvelteEslintStack({ isCI: true });
		const ids = stack.flatMap((entry) => Object.keys(entry.rules ?? {}));
		expect(ids).toContain('mote/no-class-suffix-identifier');
		expect(ids.some((id) => id.startsWith('conventions/'))).toBe(false);
	});

	it('enables the svelte hygiene rules under the code-sort namespace', () => {
		const stack = createSvelteEslintStack({ isCI: true });
		const ids = stack.flatMap((entry) => Object.keys(entry.rules ?? {}));
		expect(ids).toContain('code-sort/button-explicit-type');
		expect(ids).toContain('code-sort/dom-ref-null');
		expect(ids).toContain('code-sort/no-irregular-whitespace-text');
	});
});
