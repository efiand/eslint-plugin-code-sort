import type { Rule } from 'eslint';
import type { Node } from 'estree';

type SvelteTextLike = {
	value?: string;
	type?: string;
};

/**
 * Core `no-irregular-whitespace` set minus NBSP (U+00A0): NBSP is the sanctioned
 * literal for Russian typography in template text and must not be flagged.
 */
const IRREGULAR_WHITESPACE_PATTERN = /[\u000B\u0085\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]/gu;

/** Position of an occurrence inside the text node, relative to its own start. */
function resolvePosition(node: Node & SvelteTextLike, offset: number): { column: number; line: number } {
	const start = node.loc?.start ?? { column: 0, line: 0 };
	const text = node.value ?? '';
	let line = start.line;
	let column = start.column + offset;
	for (let index = 0; index < offset; index += 1) {
		if (text[index] === '\n') {
			line += 1;
			column = 0;
		} else {
			column += 1;
		}
	}
	return { column, line };
}

const noIrregularWhitespaceTextRule: Rule.RuleModule = {
	create(context) {
		return {
			SvelteText(node: Node & SvelteTextLike) {
				const text = node.value;
				if (typeof text !== 'string' || !text) {
					return;
				}
				IRREGULAR_WHITESPACE_PATTERN.lastIndex = 0;
				for (const match of text.matchAll(IRREGULAR_WHITESPACE_PATTERN)) {
					const offset = match.index ?? 0;
					const codePoint = text.codePointAt(offset) ?? 0;
					context.report({
						data: { code: codePoint.toString(16).toUpperCase().padStart(4, '0') },
						loc: {
							end: resolvePosition(node, offset + 1),
							start: resolvePosition(node, offset),
						},
						messageId: 'irregularWhitespace',
					});
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				'Irregular whitespace in svelte template text is flagged except NBSP (U+00A0), the sanctioned Russian typography literal.',
		},
		messages: {
			irregularWhitespace:
				'Irregular whitespace (U+{{code}}) in template text; use a regular space, or NBSP (U+00A0) for Russian typography.',
		},
		schema: [],
		type: 'problem',
	},
};

export { noIrregularWhitespaceTextRule };
