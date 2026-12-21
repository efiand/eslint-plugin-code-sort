import { moteTemplateParser } from './mote-parser.js';

import type { Linter } from 'eslint';

type MoteStackOptions = {
	/** Extra rules layered on top of the finished mote layer. */
	rules?: Record<string, Linter.RuleEntry>;
	/** Glob of mote script files that get the component ladder. */
	scriptFiles?: string;
	/** Glob of mote template files. */
	templateFiles?: string;
};

/**
 * mote-js layer for the ESLint flat config. It is meant to be stacked on top of
 * `createRecommendedEslintStack()` from `@mote-js/conventions`: that stack owns the rest of
 * the module ladder and registers the `code-sort` plugin, while this stack owns the mote template
 * parser, the mote attribute order and the reactive rung of component scripts. The script ladder
 * beyond the reactive rung stays the neutral canon's job — the two branches complement, never
 * collide. This stack deliberately does not re-register `code-sort`: the recommended stack already
 * binds the namespace, and re-binding the rolldown-inlined copy would be a plugin redefinition.
 */
export function createMoteEslintStack(options: MoteStackOptions = {}): Linter.Config[] {
	const scriptFiles = options.scriptFiles ?? 'src/**/*.client.ts';
	const templateFiles = options.templateFiles ?? 'src/**/*.html';

	return [
		{
			files: [templateFiles],
			languageOptions: {
				parser: moteTemplateParser,
			},
			rules: {
				'code-sort/template-attributes-order': 'error',
			},
		},

		{
			files: [scriptFiles],
			rules: {
				'code-sort/script-order': ['error', { scriptRanks: 'mote-component' }],
			},
		},

		...(options.rules ? [{ rules: options.rules }] : []),
	];
}
