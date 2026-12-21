import { Linter } from 'eslint';
import { parseForESLint } from 'svelte-eslint-parser';
import { parser as tsParser } from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { buttonExplicitTypeRule } from '../src/rules/hygiene/button-explicit-type.js';
import { domRefNullRule } from '../src/rules/hygiene/dom-ref-null.js';
import { noIrregularWhitespaceTextRule } from '../src/rules/hygiene/no-irregular-whitespace-text.js';

import type { Rule } from 'eslint';

const IDEOGRAPHIC_SPACE = '\u3000';

/** NBSP (U+00A0) is the sanctioned Russian typography literal and must stay quiet. */
const NBSP = '\u00A0';

const linter = new Linter();

function verifySvelte(code: string, ruleId: string, rule: Rule.RuleModule) {
	return linter.verify(
		code,
		{
			// Без `files` базовый конфиг flat-config покрывает только JS-расширения, а файл — `.svelte`.
			files: ['**/*.svelte'],
			languageOptions: {
				parser: { parseForESLint },
				// `<script lang="ts">` парсит typescript-eslint, а не espree по умолчанию.
				parserOptions: { parser: tsParser },
			},
			plugins: {
				test: {
					rules: {
						[ruleId]: rule,
					},
				},
			},
			rules: {
				[`test/${ruleId}`]: 'error',
			},
		},
		{ filename: 'Fixture.svelte' },
	);
}

describe('code-sort/button-explicit-type', () => {
	it('reports a button without an explicit type', () => {
		const code = '<button onclick={() => 1}>+</button>\n';
		const messages = verifySvelte(code, 'button-explicit-type', buttonExplicitTypeRule);
		expect(messages).toHaveLength(1);
		expect(messages[0]?.messageId).toBe('missingType');
	});

	it('stays quiet on a button with a literal, expression or bound type', () => {
		const literal = '<button type="button">ok</button>\n';
		const bound = '<button bind:type={type}>ok</button>\n';
		expect(verifySvelte(literal, 'button-explicit-type', buttonExplicitTypeRule)).toEqual([]);
		expect(verifySvelte(bound, 'button-explicit-type', buttonExplicitTypeRule)).toEqual([]);
	});
});

describe('code-sort/dom-ref-null', () => {
	it('reports a DOM ref that is neither $state(null) nor typed T | null', () => {
		const code = [
			'<script lang="ts">',
			'\tlet buttonElement: HTMLElement | undefined = $state();',
			'</script>',
			'',
			'<button bind:this={buttonElement} type="button">+</button>',
			'',
		].join('\n');
		const messages = verifySvelte(code, 'dom-ref-null', domRefNullRule);
		expect(messages.map((message) => message.messageId)).toEqual(['badInit', 'badType']);
	});

	it('stays quiet on a $state.raw(null) ref typed T | null', () => {
		const code = [
			'<script lang="ts">',
			'\tlet buttonElement: HTMLElement | null = $state.raw(null);',
			'</script>',
			'',
			'<button bind:this={buttonElement} type="button">+</button>',
			'',
		].join('\n');
		expect(verifySvelte(code, 'dom-ref-null', domRefNullRule)).toEqual([]);
	});
});

describe('code-sort/no-irregular-whitespace-text', () => {
	it('flags irregular whitespace but sanctions NBSP in template text', () => {
		const flagged = `<p>Привет${IDEOGRAPHIC_SPACE}мир</p>\n`;
		const messages = verifySvelte(flagged, 'no-irregular-whitespace-text', noIrregularWhitespaceTextRule);
		expect(messages).toHaveLength(1);
		expect(messages[0]?.messageId).toBe('irregularWhitespace');
		expect(messages[0]?.message).toContain('U+3000');

		const sanctioned = `<p>Привет${NBSP}мир</p>\n`;
		expect(verifySvelte(sanctioned, 'no-irregular-whitespace-text', noIrregularWhitespaceTextRule)).toEqual([]);
	});
});
