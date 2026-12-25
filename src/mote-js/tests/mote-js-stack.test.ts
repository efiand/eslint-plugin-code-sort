import { describe, expect, it } from 'vitest';

import { createMoteJsEslintStack } from '../mote-js-stack.js';

describe('createMoteJsEslintStack', () => {
	it('leaves the code-sort plugin to the recommended stack', () => {
		const stack = createMoteJsEslintStack();
		const hasCodeSortPlugin = stack.some((entry) => entry.plugins && 'code-sort' in entry.plugins);
		expect(hasCodeSortPlugin).toBe(false);
	});

	it('pairs the mote-js template parser with the attribute-order rule', () => {
		const stack = createMoteJsEslintStack();
		const block = stack.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(block?.languageOptions?.parser).toBeDefined();
		expect(block?.files).toEqual(['src/**/*.html']);
	});

	it('switches off type-aware rules and skips markdown fences on template files', () => {
		const stack = createMoteJsEslintStack();
		const block = stack.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(block?.ignores).toEqual(['**/*.md/**']);
		// The mote-js parser yields no TypeScript program, so a strictTypeChecked rule must not run here.
		expect(block?.rules?.['@typescript-eslint/await-thenable']).toBe('off');
		// `consistent-type-imports` requires type information but is NOT in `disableTypeChecked`
		// (typescript-eslint categorises it as stylistic), so it must be turned off explicitly.
		expect(block?.rules?.['@typescript-eslint/consistent-type-imports']).toBe('off');
	});

	it('enables code-sort/script-order with the mote-js-component ladder', () => {
		const stack = createMoteJsEslintStack();
		const block = stack.find((entry) => entry.rules && 'code-sort/script-order' in entry.rules);
		const entry = block?.rules?.['code-sort/script-order'];
		expect(Array.isArray(entry) ? entry[0] : entry).toBe('error');
		// The ladder arrives as a flat rule option: the rule reads nothing but its own options.
		expect(Array.isArray(entry) ? entry[1] : undefined).toEqual({
			scriptRanks: 'mote-js-component',
		});
		expect(block?.files).toEqual(['src/**/*.client.ts']);
	});

	it('allows a thrown Response over typed sources, never over a projectless file', () => {
		const stack = createMoteJsEslintStack();
		const allowance = stack.find((entry) => entry.rules?.['@typescript-eslint/only-throw-error'] !== undefined);
		expect(allowance?.rules?.['@typescript-eslint/only-throw-error']).toEqual(['error', { allow: ['Response'] }]);
		// Not scoped to a module part: framework sources and tests throw answers too.
		expect(allowance?.files).toEqual(['**/*.ts']);
		// The rule reads a TypeScript program, and a type-aware rule on a file the project never resolves aborts
		// the whole run instead of reporting one file — so the allowance names the projectless shapes out.
		expect(allowance?.ignores).toEqual(['**/*.d.ts', '**/*.config.ts', '**/*.md/**']);
		// A mote-js template parses without a program: the template block keeps its own `off`.
		const templateBlock = stack.find((entry) => entry.languageOptions?.parser !== undefined);
		expect(templateBlock?.rules?.['@typescript-eslint/only-throw-error']).toBe('off');
		// The caller's extras stay last, so a host can still narrow the allowance back down.
		const narrowed = createMoteJsEslintStack({ rules: { '@typescript-eslint/only-throw-error': 'error' } });
		expect(narrowed.at(-1)?.rules?.['@typescript-eslint/only-throw-error']).toBe('error');
	});

	it('derives both module globs from one scope', () => {
		const stack = createMoteJsEslintStack({ include: ['packages', 'examples'] });
		const templateBlock = stack.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		const scriptBlock = stack.find((entry) => entry.rules && 'code-sort/script-order' in entry.rules);
		// The framework pairs `X.html` with `X.client.ts`, so one scope names both and neither can drift.
		expect(templateBlock?.files).toEqual(['packages/**/*.html', 'examples/**/*.html']);
		expect(scriptBlock?.files).toEqual(['packages/**/*.client.ts', 'examples/**/*.client.ts']);
	});

	it('opens the glob for a repository root and trims a trailing slash', () => {
		const root = createMoteJsEslintStack({ include: '.' });
		const rootBlock = root.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(rootBlock?.files).toEqual(['**/*.html']);

		const slashed = createMoteJsEslintStack({ include: 'src/' });
		const slashedBlock = slashed.find((entry) => entry.rules && 'code-sort/template-attributes-order' in entry.rules);
		expect(slashedBlock?.files).toEqual(['src/**/*.html']);
	});

	it('layers extra rules on top of the finished mote-js layer', () => {
		const stack = createMoteJsEslintStack({ rules: { 'code-sort/module-order': 'error' } });
		const last = stack.at(-1);
		expect(last?.rules).toEqual({ 'code-sort/module-order': 'error' });
	});
});
