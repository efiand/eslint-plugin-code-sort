import type { Rule } from 'eslint';
import type { MoteJsAttribute, MoteJsChild, MoteJsElement, MoteJsProgram } from './mote-js-parser.js';

type SortTuple = (number | string)[];

/**
 * Native HTML boolean spellings plus mote-js UI/ARIA booleans (`is*` / `has*`), mirroring the
 * framework's `BOOLEAN_SORT_ATTRIBUTE_PATTERN`. Tested against the camelCase form of the name:
 * the framework addresses `is-primary` and `isPrimary` as one prop (`camelName`, 2.5), so both
 * spellings belong to the same group.
 */
const BOOLEAN_ATTRIBUTE_PATTERN =
	/^(?:async|autofocus|autoplay|checked|controls|defer|disabled|hidden|loop|module|multiple|muted|nomodule|novalidate|open|readonly|required|reversed|selected|is[A-Z]\w*|has[A-Z]\w*)$/u;

const EVENT_ATTRIBUTE_PATTERN = /^on[a-z]/u;

const GROUP_BOOLEAN = 2;
const GROUP_CLASS = 0;
const GROUP_DATA = 3;
const GROUP_DIRECTIVE = 4;
const GROUP_EVENT = 5;
const GROUP_VALUED = 1;

function checkElementOrder(
	context: Rule.RuleContext,
	attributes: readonly MoteJsAttribute[],
	isAlphabeticalSort: boolean,
): boolean {
	const [firstAttrInOrder] = attributes;
	if (!firstAttrInOrder) {
		return false;
	}
	let previous = firstAttrInOrder;
	for (let index = 1; index < attributes.length; index += 1) {
		const current = attributes[index];
		if (!current) {
			continue;
		}
		const previousTuple = getAttributeSortTuple(previous, isAlphabeticalSort);
		const currentTuple = getAttributeSortTuple(current, isAlphabeticalSort);
		if (compareSortTuple(currentTuple, previousTuple) < 0) {
			context.report({
				data: {
					current: current.name,
					previous: previous.name,
				},
				fix(fixer: Rule.RuleFixer) {
					return fixAttributeOrder(context, attributes, isAlphabeticalSort, fixer);
				},
				messageId: 'moteJsExpectedOrder',
				// MoteJsAttribute is a plain AST node of our own parser, not an ESTree one.
				node: current as unknown as never,
			});
			return true;
		}
		previous = current;
	}
	return false;
}

function collectElements(nodes: readonly MoteJsChild[], elements: MoteJsElement[] = []): MoteJsElement[] {
	for (const node of nodes) {
		if (node.type !== 'MoteJsElement') {
			continue;
		}
		elements.push(node);
		collectElements(node.children, elements);
	}
	return elements;
}

function compareSortTuple(left: SortTuple, right: SortTuple): number {
	const length = Math.max(left.length, right.length);
	for (let index = 0; index < length; index += 1) {
		const leftValue = left[index] ?? '';
		const rightValue = right[index] ?? '';
		if (leftValue < rightValue) {
			return -1;
		}
		if (leftValue > rightValue) {
			return 1;
		}
	}
	return 0;
}

/**
 * The mote-js branch of the attribute-order rule: parses the template through the mote-js parser's
 * AST and walks `Program` manually, so no reliance on ESLint traversing our custom node types.
 */
function createMoteJsAttributesListener(context: Rule.RuleContext): Rule.RuleListener {
	const rawOptions = (context.options[0] ?? {}) as Record<string, unknown>;
	const isAlphabeticalSort = typeof rawOptions['alphabetical'] === 'boolean' ? rawOptions['alphabetical'] : true;
	return {
		Program(node) {
			const program = node as unknown as MoteJsProgram;
			const elements = collectElements(program.body);
			for (const element of elements) {
				if (element.attributes.length <= 1) {
					continue;
				}
				checkElementOrder(context, element.attributes, isAlphabeticalSort);
			}
		},
	};
}

/** Rewrites the whole attribute list as one span, keeping the original inter-attribute gaps. */
function fixAttributeOrder(
	context: Rule.RuleContext,
	attributes: readonly MoteJsAttribute[],
	isAlphabeticalSort: boolean,
	fixer: Rule.RuleFixer,
): Rule.Fix | null {
	const firstAttr = attributes[0];
	const lastAttr = attributes.at(-1);
	if (!firstAttr || !lastAttr) {
		return null;
	}
	const sorted = attributes.toSorted((left: MoteJsAttribute, right: MoteJsAttribute) => {
		const byTuple = compareSortTuple(
			getAttributeSortTuple(left, isAlphabeticalSort),
			getAttributeSortTuple(right, isAlphabeticalSort),
		);
		if (byTuple !== 0) {
			return byTuple;
		}
		return attributes.indexOf(left) - attributes.indexOf(right);
	});
	const [sortedFirst, ...sortedRest] = sorted;
	if (!sortedFirst) {
		return null;
	}
	const gaps = attributes
		.slice(0, -1)
		.map((attr: MoteJsAttribute, gapIndex: number) =>
			context.sourceCode.text.slice(attr.range[1], attributes[gapIndex + 1]?.range[0] ?? attr.range[1]),
		);
	let text = context.sourceCode.text.slice(sortedFirst.range[0], sortedFirst.range[1]);
	for (const [attrIndex, sortedAttr] of sortedRest.entries()) {
		text += gaps[attrIndex] ?? ' ';
		text += context.sourceCode.text.slice(sortedAttr.range[0], sortedAttr.range[1]);
	}
	return fixer.replaceTextRange([firstAttr.range[0], lastAttr.range[1]], text);
}

/**
 * mote-js template attribute order: `class` → valued attributes → boolean attributes → `data-*`
 * → `m-*` directives → events (`onclick`, …). Within a group, names sort alphabetically.
 */
function getAttributeGroup(name: string): number {
	if (name === 'class') {
		return GROUP_CLASS;
	}
	if (name.startsWith('m-')) {
		return GROUP_DIRECTIVE;
	}
	if (name.startsWith('data-')) {
		return GROUP_DATA;
	}
	if (EVENT_ATTRIBUTE_PATTERN.test(name)) {
		return GROUP_EVENT;
	}
	if (BOOLEAN_ATTRIBUTE_PATTERN.test(toCamelCase(name))) {
		return GROUP_BOOLEAN;
	}
	return GROUP_VALUED;
}

function getAttributeSortTuple(attribute: MoteJsAttribute, isAlphabeticalSort: boolean): SortTuple {
	if (isAlphabeticalSort) {
		return [getAttributeGroup(attribute.name), attribute.name];
	}
	return [getAttributeGroup(attribute.name)];
}

/** The framework's `camelName` (2.5): `is-primary` and `isPrimary` address one prop. */
function toCamelCase(name: string): string {
	return name.replaceAll(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

export { BOOLEAN_ATTRIBUTE_PATTERN, createMoteJsAttributesListener, getAttributeGroup };
