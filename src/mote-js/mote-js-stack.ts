import { moteJsTemplateParser } from '@mote-js/eslint-plugin';
import ts from 'typescript-eslint';

import type { Linter } from 'eslint';

type MoteJsStackOptions = {
	/** Folders the mote modules live in; a scope, not a file pattern. Default `src`. */
	include?: string | string[];
	/** Extra rules layered on top of the finished mote-js layer. */
	rules?: Record<string, Linter.RuleEntry>;
};

/** The scope of a single-package project, which is where the framework reads its modules. */
const DEFAULT_INCLUDE = 'src';

/**
 * One module file name inside one scope. A repository root opens the glob instead of prefixing it, so
 * `include: '.'` reaches a workspace's nested packages.
 * @param scope Folder glob holding the mote modules.
 * @param suffix Suffix a module part carries — `.html` or `.client.ts`.
 */
function moduleGlob(scope: string, suffix: string): string {
	const root = scope.replace(/\/+$/u, '');

	return root === '' || root === '.' ? `**/*${suffix}` : `${root}/**/*${suffix}`;
}

/**
 * mote-js layer for the ESLint flat config. It is meant to be stacked on top of
 * `createRecommendedEslintStack()` from `@mote-js/conventions`: that stack owns the rest of
 * the module ladder and registers the `code-sort` plugin, while this stack owns the mote-js template
 * parser, the mote-js attribute order and the reactive rung of component scripts. The script ladder
 * beyond the reactive rung stays the neutral canon's job — the two branches complement, never
 * collide. This stack deliberately does not re-register `code-sort`: the recommended stack already
 * binds the namespace, and re-binding the rolldown-inlined copy would be a plugin redefinition.
 *
 * A caller names the folders its modules live in rather than the files: the framework recognises a
 * template only as `X.html` and derives both `X.client.ts` and `X.server.ts` from that same base name,
 * so an extension is never the caller's choice, and the two halves of one module cannot drift apart
 * through two independently edited globs. Markup written inside a `*.client.ts` (a hand-built
 * component's `template` string) is out of reach here by design: ESLint sees a string literal, not a
 * template file, so the attribute rule never runs on it.
 */
export function createMoteJsEslintStack(options: MoteJsStackOptions = {}): Linter.Config[] {
	const include = options.include ?? DEFAULT_INCLUDE;
	const scopes = Array.isArray(include) ? include : [include];
	const scriptFiles = scopes.map((scope) => moduleGlob(scope, '.client.ts'));
	const templateFiles = scopes.map((scope) => moduleGlob(scope, '.html'));

	return [
		{
			// A mote handler's answer vocabulary is `Response` whether it is returned or thrown: a guard signals a
			// redirect, a 401 and a 404 with `throw redirect('/login')`, which is the same object the handler would
			// have returned. `strictTypeChecked` sets `only-throw-error` bare, so the framework's own contract reads
			// as a finding. SvelteKit avoids the question by typing `redirect()` as `never` — a signature mote-js
			// cannot copy, because its `redirect()` really does return and `return redirect('/')` is valid too — so
			// the layer allows the type instead. Broad on purpose, over typed sources rather than over every file:
			// server modules, framework sources and tests all throw answers, and a host's config layer cannot tell
			// them apart. The three names below are the TypeScript shapes a conventions host reads with no project —
			// a declaration file, a config file, a Markdown fence — and a type-aware rule reaching one of them does not
			// report a finding, it aborts the entire run (`Error while loading rule … requires type information`).
			files: ['**/*.ts'],
			ignores: ['**/*.d.ts', '**/*.config.ts', '**/*.md/**'],
			rules: {
				'@typescript-eslint/only-throw-error': ['error', { allow: ['Response'] }],
			},
		},

		{
			// The recommended stack enables `ts.configs.strictTypeChecked` globally; the mote-js parser
			// yields a template AST with no TypeScript program, so those type-aware rules cannot run on a
			// template file and crash in `getParserServices`. Switch them off the way the svelte layer
			// does, and skip markdown code fences so documentation samples stay illustrative.
			// `consistent-type-imports` requires type information but is NOT in `disableTypeChecked`
			// (typescript-eslint categorises it as stylistic, not type-checked), so it is turned off here
			// explicitly to prevent the same crash on template files.
			...ts.configs.disableTypeChecked,
			files: templateFiles,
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
			files: scriptFiles,
			rules: {
				'code-sort/script-order': ['error', { scriptRanks: 'mote-js-component' }],
				// A component module is `export default { props, ... }` (1.8), so the module part is where the
				// default export is legal. The rule keeps its severity everywhere else, and the two sibling bans the
				// selector list used to carry — inline `export const`, const-bound top-level arrows — stay on here.
				'mote/no-default-export': ['error', { ignore: scriptFiles }],
			},
		},

		...(options.rules ? [{ rules: options.rules }] : []),
	];
}
