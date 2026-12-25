import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';

import { createSvelteSortAttributesConfig } from './svelte-sort-attributes.js';

import type { Linter } from 'eslint';

type SvelteStackOptions = {
	/** Globs of docs-related .svelte files, where filename-case and no-at-html-tags lose force. */
	docsSvelteFiles?: string;
	/**
	 * Whether the config is evaluated for a gate rather than an editor. Omit it — the default below reads
	 * `CI` and the npm/pnpm lifecycle name. It restates the detection of `createRecommendedEslintStack()`
	 * because the dependency runs the other way: `@mote-js/conventions` builds on this plugin, so this
	 * plugin cannot import the resolver back.
	 * @default auto-detected
	 */
	isCI?: boolean;
	/** Extra rules layered on top of the finished svelte layer. */
	rules?: Record<string, Linter.RuleEntry>;
};

/** Gate-vs-editor detection: an explicit option wins, otherwise `CI` and the lifecycle name answer. */
function isCiGate(isCI: boolean | undefined): boolean {
	if (isCI !== undefined) {
		return isCI;
	}
	return (
		process.env.CI === 'true' ||
		(process.env.npm_lifecycle_event ?? '').includes('build') ||
		(process.env.npm_lifecycle_event ?? '').includes('lint')
	);
}

/**
 * Svelte layer for the ESLint flat config. It is meant to be stacked on top of
 * `createRecommendedEslintStack()` from `@mote-js/conventions`: that stack registers the
 * `code-sort`, `mote/*` and `unicorn/*` namespaces, while this stack adds the `svelte` plugin
 * and the svelte-flavoured rules. The `code-sort` plugin is intentionally not re-registered
 * here — the recommended stack binds it, and re-binding the inlined copy would collide as a
 * plugin redefinition.
 */
export function createSvelteEslintStack(options: SvelteStackOptions = {}): Linter.Config[] {
	const isCI = isCiGate(options.isCI);
	const docsSvelteFiles = options.docsSvelteFiles ?? 'src/**/*.svelte';

	return [
		...svelte.configs.recommended,
		{
			plugins: {
				svelte,
			},
		},

		{
			files: ['**/*.svelte'],
			...ts.configs.disableTypeChecked,
		},

		{
			files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
			ignores: ['**/*.md/**'],
			languageOptions: {
				parserOptions: {
					extraFileExtensions: ['.svelte'],
					parser: ts.parser,
					projectService: true,
				},
			},
			rules: {
				'code-sort/button-explicit-type': 'error',
				'code-sort/dom-ref-null': 'error',
				'code-sort/no-irregular-whitespace-text': 'error',
				'code-sort/script-order': ['error', { scriptRanks: 'svelte-runes' }],
				'mote/no-class-suffix-identifier': 'error',
				'no-restricted-syntax': [
					'error',
					{
						message: 'Top-level callables must be function declarations, not const-bound arrows.',
						selector:
							"Program > VariableDeclaration[kind='const'] > VariableDeclarator[init.type='ArrowFunctionExpression']",
					},
					{
						message: 'Top-level callables must be function declarations, not const-bound arrows.',
						selector:
							"SvelteScriptElement > VariableDeclaration[kind='const'] > VariableDeclarator[init.type='ArrowFunctionExpression']",
					},
				],
				'svelte/button-has-type': 'error',
				'svelte/no-at-debug-tags': isCI ? 'error' : 'warn',
				'svelte/no-unnecessary-state-wrap': 'error',
				'svelte/prefer-derived-over-derived-by': 'error',
				'svelte/prefer-svelte-reactivity': 'error',
				'svelte/require-each-key': 'error',
			},
		},

		{
			files: ['**/*.svelte'],
			ignores: [docsSvelteFiles],
			rules: {
				'unicorn/filename-case': [
					'error',
					{
						cases: { pascalCase: true },
						checkDirectories: false,
						ignore: [/^\+/],
					},
				],
			},
		},

		{
			files: [docsSvelteFiles],
			rules: {
				'svelte/no-at-html-tags': 'off',
				'unicorn/filename-case': [
					'error',
					{
						cases: { kebabCase: true },
						checkDirectories: false,
					},
				],
			},
		},

		{
			files: ['**/*.svelte'],
			rules: {
				// NBSP is legitimate in typographic template text; the core flags it as a false positive.
				// `code-sort/no-irregular-whitespace-text` takes over the check and keeps NBSP sanctioned.
				'no-irregular-whitespace': 'off',
			},
		},

		{ ignores: ['**/*.md/*.svelte'] },

		createSvelteSortAttributesConfig(),

		...(options.rules ? [{ rules: options.rules }] : []),
	];
}
