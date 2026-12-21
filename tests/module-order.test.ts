import { Linter } from 'eslint';
import { parser } from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { declarationSpacingRule } from '../src/rules/declaration-spacing.js';
import { moduleOrderRule } from '../src/rules/module-order.js';

const ORDER_MESSAGE_IDS = new Set(['alphabet', 'dependency', 'partOrder', 'subOrder']);

const SPACING_MESSAGE_IDS = new Set(['blankLine', 'blankLineAfterImport', 'commentTight']);
const linter = new Linter();

function verifyDeclarationSpacing(code: string) {
	return linter.verify(code, {
		languageOptions: { ecmaVersion: 'latest', parser, parserOptions: { sourceType: 'module' } },
		plugins: {
			test: {
				rules: { 'declaration-spacing': declarationSpacingRule },
			},
		},
		rules: { 'test/declaration-spacing': 'error' },
	});
}

function verifyModuleOrder(code: string) {
	// Правило — не опция, а плагин: объект правила в `rules` ESLint клонирует и падает на DataCloneError.
	return linter.verify(code, {
		languageOptions: { ecmaVersion: 'latest', parser, parserOptions: { sourceType: 'module' } },
		plugins: {
			test: {
				rules: { 'module-order': moduleOrderRule },
			},
		},
		rules: { 'test/module-order': 'error' },
	});
}

describe('code-sort/module-order', () => {
	it('stays quiet on a module that follows the neutral canon', () => {
		const code = [
			"import path from 'node:path';",
			'',
			"import type { Node } from 'estree';",
			'',
			'const MAX = 10;',
			'',
			'const LIMIT = MAX * 2;',
			'',
			'function build(value: number): number {',
			'\treturn value + MAX;',
			'}',
			'',
			'export { build, LIMIT, MAX, path };',
			'',
		].join('\n');
		expect(verifyModuleOrder(code)).toEqual([]);
	});

	it('reports a dependent constant placed before its dependency', () => {
		const code = ['const LIMIT = MAX * 2;', '', 'const MAX = 10;', ''].join('\n');
		const messages = verifyModuleOrder(code);
		expect(messages.length).toBeGreaterThan(0);
		expect(messages.every((message) => ORDER_MESSAGE_IDS.has(message.messageId ?? ''))).toBe(true);
		expect(messages.some((message) => message.messageId === 'dependency')).toBe(true);
	});

	it('reports a constant placed after the function rung', () => {
		const code = [
			'const MAX = 10;',
			'',
			'function build(value: number): number {',
			'\treturn value + MAX;',
			'}',
			'',
			'const LIMIT = MAX * 2;',
			'',
		].join('\n');
		const messages = verifyModuleOrder(code);
		expect(messages.length).toBeGreaterThan(0);
		expect(messages.every((message) => ORDER_MESSAGE_IDS.has(message.messageId ?? ''))).toBe(true);
	});
});

describe('code-sort/declaration-spacing', () => {
	it('reports a missing blank line after the import block', () => {
		const code = ["import path from 'node:path';", 'const MAX = 10;', ''].join('\n');
		const messages = verifyDeclarationSpacing(code);
		expect(messages.length).toBeGreaterThan(0);
		expect(messages.every((message) => SPACING_MESSAGE_IDS.has(message.messageId ?? ''))).toBe(true);
	});

	it('stays quiet when the ladder spacing is honoured', () => {
		const code = ["import path from 'node:path';", '', 'const MAX = 10;', '', 'export { MAX, path };', ''].join('\n');
		expect(verifyDeclarationSpacing(code)).toEqual([]);
	});
});
