import { moteJsTemplateParser } from '@mote-js/eslint-plugin';
import ts from 'typescript-eslint';

import type { Linter } from 'eslint';

type MoteJsStackOptions = {
	/** Extra rules layered on top of the finished mote-js layer. */
	rules?: Record<string, Linter.RuleEntry>;
	/** Glob of mote-js script files that get the component ladder. */
	scriptFiles?: string;
	/** Glob of mote-js template files. */
	templateFiles?: string;
};

/**
 * mote-js layer for the ESLint flat config. It is meant to be stacked on top of
 * `createRecommendedEslintStack()` from `@mote-js/conventions`: that stack owns the rest of
 * the module ladder and registers the `code-sort` plugin, while this stack owns the mote-js template
 * parser, the mote-js attribute order and the reactive rung of component scripts. The script ladder
 * beyond the reactive rung stays the neutral canon's job — the two branches complement, never
 * collide. This stack deliberately does not re-register `code-sort`: the recommended stack already
 * binds the namespace, and re-binding the rolldown-inlined copy would be a plugin redefinition.
 */
export function createMoteJsEslintStack(options: MoteJsStackOptions = {}): Linter.Config[] {
	const scriptFiles = options.scriptFiles ?? 'src/**/*.client.ts';
	const templateFiles = options.templateFiles ?? 'src/**/*.html';

	return [
		{
			// The recommended stack enables `ts.configs.strictTypeChecked` globally; the mote-js parser
			// yields a template AST with no TypeScript program, so those type-aware rules cannot run on a
			// template file and crash in `getParserServices`. Switch them off the way the svelte layer
			// does, and skip markdown code fences so documentation samples stay illustrative.
			// `consistent-type-imports` requires type information but is NOT in `disableTypeChecked`
			// (typescript-eslint categorises it as stylistic, not type-checked), so it is turned off here
			// explicitly to prevent the same crash on template files.
			...ts.configs.disableTypeChecked,
			files: [templateFiles],
			ignores: ['**/*.md/**'],
			languageOptions: {
				parser: moteJsTemplateParser,
			},
			rules: {
				...ts.configs.disableTypeChecked.rules,
				'@typescript-eslint/consistent-type-imports': 'off',
				'code-sort/template-attributes-order': 'error',
			},
		},

		{
			files: [scriptFiles],
			rules: {
				'code-sort/script-order': ['error', { scriptRanks: 'mote-js-component' }],
			},
		},

		...(options.rules ? [{ rules: options.rules }] : []),
	];
}
