import { RuleTester } from 'eslint';
import { parser } from 'typescript-eslint';
import { describe, it } from 'vitest';

import { declarationSpacingRule } from '../src/rules/declaration-spacing.js';
import { moduleOrderRule } from '../src/rules/module-order.js';

const ruleTester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		parser,
		parserOptions: {
			sourceType: 'module',
		},
	},
});

describe('engine rules', () => {
	it('declaration-spacing — blank line after import is inserted', () => {
		ruleTester.run('declaration-spacing', declarationSpacingRule as never, {
			invalid: [
				{
					code: "import x from 'x';\nconst VALUE = 1;",
					errors: [{ messageId: 'blankLineAfterImport' }],
					filename: 'fixture.ts',
					output: "import x from 'x';\n\nconst VALUE = 1;",
				},
			],
			valid: [
				{
					code: "import x from 'x';\n\nconst VALUE = 1;",
					filename: 'fixture.ts',
				},
			],
		});
	});

	it('declaration-spacing — export tail stays dense', () => {
		ruleTester.run('declaration-spacing', declarationSpacingRule as never, {
			invalid: [
				{
					code: "export {\n  a,\n} from './a.js';\nconst VALUE = 1;",
					errors: [{ messageId: 'blankLineAfterImport' }],
					filename: 'fixture.ts',
					output: "export {\n  a,\n} from './a.js';\n\nconst VALUE = 1;",
				},
			],
			valid: [
				{
					code: "export {\n  a,\n} from './a.js';\nexport { b };\nexport type { c } from './c.js';",
					filename: 'fixture.ts',
				},
			],
		});
	});

	it('declaration-spacing — --fix inserts a blank line and drops it under JSDoc', () => {
		ruleTester.run('declaration-spacing', declarationSpacingRule as never, {
			invalid: [
				{
					code: 'const A = {\n  x: 1,\n};\nconst B = 2;',
					errors: [{ messageId: 'blankLine' }],
					filename: 'fixture.ts',
					output: 'const A = {\n  x: 1,\n};\n\nconst B = 2;',
				},
				{
					code: '/** Doc. */\n\nconst A = 1;',
					errors: [{ messageId: 'commentTight' }],
					filename: 'fixture.ts',
					output: '/** Doc. */\nconst A = 1;',
				},
			],
			valid: [],
		});
	});

	it('module-order — --fix permutes the whole ladder, import stays in place', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					code: "import x from 'x';\n\nexport const VALUE = 1;\n\nexport type Value = number;",
					errors: [{ messageId: 'partOrder' }],
					filename: 'fixture.ts',
					output: "import x from 'x';\n\nexport type Value = number;\n\nexport const VALUE = 1;",
				},
			],
			valid: [],
		});
	});

	it('module-order — --fix keeps the barrier: classes never cross each other', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					// The engine does not know what a `class` reads, so declarations are never moved across it.
					code: 'class Holder {}\n\nconst VALUE = 1;\n\ntype Data = number;\n\nclass Other {}\n\nconst AGAIN = 2;',
					errors: [{ messageId: 'partOrder' }, { messageId: 'alphabet' }],
					filename: 'fixture.ts',
					output: 'class Holder {}\n\ntype Data = number;\n\nconst VALUE = 1;\n\nclass Other {}\n\nconst AGAIN = 2;',
				},
			],
			valid: [],
		});
	});

	it('module-order — --fix stays silent when the ladder cannot satisfy a dependency', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					// An immediately evaluated read: rank permutation cannot resolve the conflict, the body stays with a human.
					code: 'export const LIST = items;\n\nexport const items: number[] = [];',
					errors: [{ messageId: 'dependency' }],
					filename: 'fixture.ts',
					output: null,
				},
			],
			valid: [
				{
					// A type names a value without reading it: the compiler resolves it lazily, no ordering is required.
					code: 'export type Kind = typeof VALUE;\n\nexport const VALUE = 1;',
					filename: 'fixture.ts',
				},
				{
					// The body executes after the statement: a forward reference up the file is legal.
					code: 'const ROUTES = [{ load: () => slug }];\n\nconst slug = 1;',
					filename: 'fixture.ts',
				},
			],
		});
	});

	it('module-order — --fix keeps the file header on top', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					// A comment above the first statement reads as the module header: the declaration moves away, it stays.
					code: '/** What this file is about. */\n\nconst VALUE = 1;\n\ntype Data = number;',
					errors: [{ messageId: 'partOrder' }],
					filename: 'fixture.ts',
					output: '/** What this file is about. */\n\ntype Data = number;\n\nconst VALUE = 1;',
				},
			],
			valid: [],
		});
	});

	it('module-order — function after types', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					code: 'function foo() {}\n\ntype Foo = { x: number };',
					errors: [{ messageId: 'partOrder' }],
					filename: 'fixture.ts',
					output: 'type Foo = { x: number };\n\nfunction foo() {}',
				},
			],
			valid: [
				{
					code: 'type Foo = { x: number };\n\nfunction foo() {}',
					filename: 'fixture.ts',
				},
				{
					code: [
						'const demoRule = {',
						'  create() {',
						'    return {',
						'      Program() {',
						'        helper();',
						'      },',
						'    };',
						'  },',
						"  meta: { type: 'problem', schema: [] },",
						'};',
						'const demoPlugin = { rules: { demo: demoRule } };',
						'function helper() {}',
						'export default demoPlugin;',
					].join('\n'),
					filename: 'eslint-plugin-fixture.js',
				},
			],
		});
	});

	it('module-order — export function rises like a plain function', () => {
		ruleTester.run('module-order', moduleOrderRule as never, {
			invalid: [
				{
					// The function body reads later than the statement itself is evaluated: one ladder remains — it lifts the const above the function.
					code: "export function usesConst(): string {return VALUE;}\n\nexport const VALUE = 'x';",
					errors: [{ messageId: 'partOrder' }],
					filename: 'fixture.ts',
					output: "export const VALUE = 'x';\n\nexport function usesConst(): string {return VALUE;}",
				},
			],
			valid: [
				{
					code: "export function draftOf(): string {return formFrom();}\n\nexport function formFrom(): string {return '';}",
					filename: 'fixture.ts',
				},
			],
		});
	});
});
