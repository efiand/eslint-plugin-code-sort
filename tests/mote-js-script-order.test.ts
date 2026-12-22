import { RuleTester } from 'eslint';
import { parser } from 'typescript-eslint';
import { describe, it } from 'vitest';

import { svelteScriptOrderRule } from '../src/rules/script-order-svelte.js';

const ruleTester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		parser,
		parserOptions: {
			sourceType: 'module',
		},
	},
});

describe('script-order — mote-js-component ladder', () => {
	it('accepts the reactive rung in signal → computed → effect order', () => {
		ruleTester.run('script-order', svelteScriptOrderRule, {
			invalid: [],
			valid: [
				{
					code: 'const count = signal(0);\nconst total = computed(() => count() + 1);',
					filename: 'index.client.ts',
					options: [{ scriptRanks: 'mote-js-component' }],
				},
				{
					code: 'effect(() => {});',
					filename: 'index.client.ts',
					options: [{ scriptRanks: 'mote-js-component' }],
				},
				{
					// The mote-js mode ranks the reactive rung only; everything else stays
					// the neutral canon's job and this rule keeps quiet about it.
					code: 'const VALUE = 1;\nlet counter = 0;\n\nfunction tick() {\n\tcounter += 1;\n}',
					filename: 'index.client.ts',
					options: [{ scriptRanks: 'mote-js-component' }],
				},
			],
		});
	});

	it('reports the reactive rung inversions', () => {
		ruleTester.run('script-order', svelteScriptOrderRule, {
			invalid: [
				{
					// Independent declarations: no binding dependency may mute the check.
					code: 'const total = computed(() => 1 + 1);\nconst count = signal(0);',
					errors: [{ messageId: 'subOrder' }],
					filename: 'index.client.ts',
					options: [{ scriptRanks: 'mote-js-component' }],
				},
				{
					code: 'const b = signal(1);\nconst a = signal(0);',
					errors: [{ messageId: 'alphabet' }],
					filename: 'index.client.ts',
					options: [{ scriptRanks: 'mote-js-component' }],
				},
			],
			valid: [],
		});
	});
});
