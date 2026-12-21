import { QuoteType, Tokenizer } from 'htmlparser2';

import { CODE_SORT_PLUGIN_VERSION } from '../version.js';

import type { TokenizerCallbacks } from 'htmlparser2';

type MoteAttribute = {
	/** Span of the whole attribute, name and quotes included. */
	loc: MoteLoc;
	name: string;
	range: [number, number];
	type: 'MoteAttribute';
	/** The value text without quotes; `null` for a bare `disabled`. */
	value: null | string;
};

type MoteChild = MoteElement | MoteText;

type MoteElement = {
	attributes: MoteAttribute[];
	children: MoteChild[];
	loc: MoteLoc;
	range: [number, number];
	tag: string;
	type: 'MoteElement';
};

type MoteLoc = {
	end: MotePosition;
	start: MotePosition;
};

type MotePosition = {
	column: number;
	line: number;
};

type MoteProgram = {
	body: MoteChild[];
	comments: never[];
	loc: MoteLoc;
	range: [number, number];
	sourceType: 'module';
	tokens: never[];
	type: 'Program';
};

type MoteText = {
	loc: MoteLoc;
	range: [number, number];
	type: 'MoteText';
	value: string;
};

// Void elements never hold children; a stack frame for one would swallow the next element.
// The list is short on purpose: a mote template markup uses nothing beyond these.
const VOID_TAGS = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'param',
	'source',
	'track',
	'wbr',
]);

function buildLoc(offsets: readonly number[], start: number, end: number): MoteLoc {
	return { end: offsetToPosition(offsets, end), start: offsetToPosition(offsets, start) };
}

function collectLineOffsets(code: string): number[] {
	const offsets = [0];
	for (let index = 0; index < code.length; index += 1) {
		if (code[index] === '\n') {
			offsets.push(index + 1);
		}
	}
	return offsets;
}

/** Binary search over the line-start table: the line a character offset falls into. */
function offsetToPosition(offsets: readonly number[], offset: number): MotePosition {
	let low = 0;
	let high = offsets.length - 1;
	while (low < high) {
		const mid = Math.ceil((low + high) / 2);
		if ((offsets[mid] ?? 0) <= offset) {
			low = mid;
		} else {
			high = mid - 1;
		}
	}
	return { column: offset - (offsets[low] ?? 0), line: low + 1 };
}

/**
 * The mote template AST: `Tokenizer`-driven, span-accurate, without the repair layer a browser
 * parser adds. Comments and doctypes are dropped — the tree only feeds the attribute-order rule,
 * which reads elements and their attributes.
 */
function parseMoteTemplate(code: string): MoteProgram {
	const lineOffsets = collectLineOffsets(code);
	const root: MoteElement = {
		attributes: [],
		children: [],
		loc: buildLoc(lineOffsets, 0, code.length),
		range: [0, code.length],
		tag: '#root',
		type: 'MoteElement',
	};
	const stack: MoteElement[] = [root];

	let pendingTag = '';
	let pendingStart = 0;
	let pendingAttributes: MoteAttribute[] = [];
	let attrNameStart = -1;
	let attrNameEnd = -1;
	let attrValueStart = -1;
	let attrValueEnd = -1;
	let attrQuote = QuoteType.NoValue;

	function top(): MoteElement {
		return stack.at(-1) ?? root;
	}

	function addText(start: number, end: number): void {
		const node: MoteText = {
			loc: buildLoc(lineOffsets, start, end),
			range: [start, end],
			type: 'MoteText',
			value: code.slice(start, end),
		};
		top().children.push(node);
	}

	/** The quote type alone decides value presence: `disabled` has none, `disabled=""` has an empty one. */
	function flushAttribute(): void {
		if (attrNameStart < 0) {
			return;
		}
		const hasValue = attrQuote !== QuoteType.NoValue;
		const end = !hasValue ? attrNameEnd : attrQuote === QuoteType.Unquoted ? attrValueEnd : attrValueEnd + 1;
		pendingAttributes.push({
			loc: buildLoc(lineOffsets, attrNameStart, end),
			name: code.slice(attrNameStart, attrNameEnd),
			range: [attrNameStart, end],
			type: 'MoteAttribute',
			value: hasValue ? code.slice(attrValueStart, attrValueEnd) : null,
		});
		attrNameStart = -1;
		attrValueStart = -1;
		attrQuote = QuoteType.NoValue;
	}

	function openElement(tagBodyEnd: number, selfClosed: boolean): void {
		if (!pendingTag) {
			return;
		}
		const element: MoteElement = {
			attributes: pendingAttributes,
			children: [],
			loc: buildLoc(lineOffsets, pendingStart, tagBodyEnd + 1),
			range: [pendingStart, tagBodyEnd + 1],
			tag: pendingTag,
			type: 'MoteElement',
		};
		top().children.push(element);
		pendingTag = '';
		pendingAttributes = [];
		if (!selfClosed && !VOID_TAGS.has(element.tag.toLowerCase())) {
			stack.push(element);
		}
	}

	/** Pops up to the matching open tag; a stray end tag leaves the tree as it stands. */
	function closeElement(start: number, end: number): void {
		const lower = code.slice(start, end).toLowerCase();
		let depth = -1;
		for (let index = stack.length - 1; index >= 1; index -= 1) {
			const frame = stack[index];
			if (frame?.tag.toLowerCase() === lower) {
				depth = index;
				break;
			}
		}
		if (depth < 0) {
			return;
		}
		while (stack.length > depth) {
			const popped = stack.pop();
			if (popped) {
				popped.range = [popped.range[0], end + 1];
				popped.loc = buildLoc(lineOffsets, popped.range[0], end + 1);
			}
		}
	}

	const callbacks: TokenizerCallbacks = {
		isInForeignContext() {
			return false;
		},
		onattribdata(start, endIndex) {
			attrValueStart = start;
			attrValueEnd = endIndex;
		},
		onattribend(quote) {
			attrQuote = quote;
			flushAttribute();
		},
		onattribentity() {},
		onattribname(start, endIndex) {
			attrNameStart = start;
			attrNameEnd = endIndex;
		},
		oncdata(start, endIndex, endOffset) {
			addText(start, endIndex - endOffset);
		},
		onclosetag(start, endIndex) {
			closeElement(start, endIndex);
		},
		oncomment() {},
		ondeclaration() {},
		onend() {},
		onopentagend(endIndex) {
			openElement(endIndex, false);
		},
		onopentagname(start, endIndex) {
			pendingTag = code.slice(start, endIndex);
			// The `<` sits one character before the name; the element span covers it.
			pendingStart = start - 1;
			pendingAttributes = [];
			attrNameStart = -1;
		},
		onprocessinginstruction() {},
		onselfclosingtag(endIndex) {
			openElement(endIndex, true);
		},
		ontext(start, endIndex) {
			addText(start, endIndex);
		},
		ontextentity() {},
	};

	const tokenizer = new Tokenizer({ decodeEntities: false, recognizeSelfClosing: true }, callbacks);
	tokenizer.write(code);
	tokenizer.end();

	return {
		body: root.children,
		comments: [],
		loc: root.loc,
		range: root.range,
		sourceType: 'module',
		tokens: [],
		type: 'Program',
	};
}

const moteTemplateParser = {
	// ESLint ≥9.13 serializes the resolved config; a parser without `meta` is inlined verbatim and
	// its `parseForESLint` function crashes the dump. The identity lets ESLint reference the parser
	// by name/version instead of serializing it.
	meta: {
		name: 'eslint-plugin-code-sort/mote-template-parser',
		version: CODE_SORT_PLUGIN_VERSION,
	},
	parseForESLint(code: string): { ast: MoteProgram } {
		return { ast: parseMoteTemplate(code) };
	},
};

export type { MoteAttribute, MoteChild, MoteElement, MoteLoc, MotePosition, MoteProgram, MoteText };
export { moteTemplateParser };
