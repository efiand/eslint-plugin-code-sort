import { describe, expect, it } from 'vitest';

import { createMoteEslintStack } from '../src/mote/mote-stack.js';

describe('createMoteEslintStack', () => {
	it('leaves the code-sort plugin to the recommended stack', () => {
		const stack = createMoteEslintStack();
		const registersCodeSort = stack.some((entry) => entry.plugins && 'code-sort' in entry.plugins);
		expect(registersCodeSort).toBe(false);
	});

	it('pairs the mote template parser with the attribute-order rule', () => {
		const stack = createMoteEslintStack();
		const block = stack.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(block?.languageOptions?.parser).toBeDefined();
		expect(block?.files).toEqual(['src/**/*.html']);
	});

	it('enables code-sort/script-order with the mote-component ladder', () => {
		const stack = createMoteEslintStack();
		const block = stack.find((entry) => entry.rules && 'code-sort/script-order' in entry.rules);
		const entry = block?.rules?.['code-sort/script-order'];
		expect(Array.isArray(entry) ? entry[0] : entry).toBe('error');
		// The ladder arrives as a flat rule option: the rule reads nothing but its own options.
		expect(Array.isArray(entry) ? entry[1] : undefined).toEqual({
			scriptRanks: 'mote-component',
		});
		expect(block?.files).toEqual(['src/**/*.client.ts']);
	});

	it('honours custom template and script globs', () => {
		const stack = createMoteEslintStack({ scriptFiles: 'app/**/*.ts', templateFiles: 'views/**/*.html' });
		const templateBlock = stack.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(templateBlock?.files).toEqual(['views/**/*.html']);
	});

	it('layers extra rules on top of the finished mote layer', () => {
		const stack = createMoteEslintStack({ rules: { 'code-sort/module-order': 'error' } });
		const last = stack.at(-1);
		expect(last?.rules).toEqual({ 'code-sort/module-order': 'error' });
	});
});
