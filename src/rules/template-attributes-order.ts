import { createMoteJsAttributesListener } from '../mote-js/mote-js-template-order.js';

import type { Rule, SourceCode } from 'eslint';
import type { AST } from 'vue-eslint-parser';

type AttrOrderItem = readonly string[] | string;

type SortLayoutContext = {
	attributePosition: Record<string, number>;
	isAlphabeticalSort: boolean;
	listRenderingIndex: number;
	pinnedStatic: readonly string[];
	sourceCode: SourceCode;
};

type SortTuple = (number | string)[];

type VueDirective = AST.VDirective;

type VueParserServices = {
	defineTemplateBodyVisitor?: (
		listeners: { VStartTag?: (node: AST.VStartTag) => void },
		globalListeners: Record<string, never>,
	) => Rule.RuleListener;
};

type VueTemplateAttribute = AST.VAttribute | AST.VDirective;

const ATTR = {
	ATTR_DYNAMIC: 'ATTR_DYNAMIC',
	ATTR_EXPLICIT_BOOL: 'ATTR_EXPLICIT_BOOL',
	ATTR_SHORTHAND_BOOL: 'ATTR_SHORTHAND_BOOL',
	ATTR_STATIC: 'ATTR_STATIC',
	COMPONENT_IS: 'COMPONENT_IS',
	CONDITIONALS: 'CONDITIONALS',
	CONTENT: 'CONTENT',
	DEFINITION: 'DEFINITION',
	EVENTS: 'EVENTS',
	GLOBAL: 'GLOBAL',
	LIST_RENDERING: 'LIST_RENDERING',
	OTHER_DIRECTIVES: 'OTHER_DIRECTIVES',
	RENDER_MODIFIERS: 'RENDER_MODIFIERS',
	SLOT: 'SLOT',
	TWO_WAY_BINDING: 'TWO_WAY_BINDING',
	UNIQUE: 'UNIQUE',
};

const EXPLICIT_BOOL_BIND_ARG_NAMES = new Set(['checked', 'disabled', 'readonly', 'required', 'selected']);

const LEADING_CLASS = 0;
const LEADING_CLASS_BIND = 1;
const LEADING_PIN_BASE = 4;
const LEADING_STYLE = 2;
const LEADING_STYLE_BIND = 3;

const TEMPLATE_ATTR_MESSAGES = {
	expectedOrder: 'Attribute «{{current}}» should come before «{{previous}}» (vue.md § attribute order).',
	moteJsExpectedOrder: 'Attribute «{{current}}» should come before «{{previous}}» (mote-js template attribute order).',
};

/**
 * Attribute order inside `<template>`:
 * - first: `class` → `:class` → `style` → `:style` → `id` → `tag`;
 * - then `:is` / `v-is` (treated like `tag`, before directives);
 * - then `v-*` except `v-on` / `v-html` / `v-text` (sub-order follows vue/attributes-order);
 * - then `ref` / `key`, statics and `:` compared by **name** (a literal counts as a binding); then explicit
 *   `:is-*`, `:checked`, `:disabled`, `:required`, `:readonly`, `:selected`; then boolean shorthands;
 *   `@` / `v-on`, `v-html` / `v-text`;
 * - `:key` / `key` directly after `v-for` on the same tag.
 */
const VUE_TEMPLATE_ATTRIBUTES_ORDER = [
	'DEFINITION',
	'COMPONENT_IS',
	'LIST_RENDERING',
	'CONDITIONALS',
	'RENDER_MODIFIERS',
	'TWO_WAY_BINDING',
	'OTHER_DIRECTIVES',
	'SLOT',
	'UNIQUE',
	['ATTR_STATIC', 'GLOBAL', 'ATTR_DYNAMIC'],
	'ATTR_EXPLICIT_BOOL',
	'ATTR_SHORTHAND_BOOL',
	'EVENTS',
	'CONTENT',
];

const VUE_TEMPLATE_PINNED_STATIC = ['class', 'id', 'tag'] as const;

function buildAttributePositionMap(order: readonly AttrOrderItem[]): Record<string, number> {
	const attributePosition: Record<string, number> = {};
	order.forEach((item, index) => {
		if (Array.isArray(item)) {
			for (const attr of item) {
				if (typeof attr === 'string') {
					attributePosition[attr] = index;
				}
			}
			return;
		}
		if (typeof item === 'string') {
			attributePosition[item] = index;
		}
	});
	return attributePosition;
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

function directiveKey(directive: VueDirective): AST.VDirectiveKey {
	return directive.key;
}

function getAttributeName(sourceCode: SourceCode, attribute: VueTemplateAttribute): string {
	if (isVDirective(attribute)) {
		const key = directiveKey(attribute);
		if (isVBind(attribute)) {
			return key.argument ? vueSourceText(sourceCode, key.argument) : 'v-bind';
		}
		let text = `v-${key.name.name}`;
		if (key.argument) {
			text += `:${vueSourceText(sourceCode, key.argument)}`;
		}
		for (const modifier of key.modifiers) {
			text += `.${modifier.name}`;
		}
		return text;
	}
	if (isVAttribute(attribute)) {
		return attribute.key.name;
	}
	return '';
}

function getAttributeSortName(sourceCode: SourceCode, attribute: VueTemplateAttribute): string {
	if (isVDirective(attribute) && isVBind(attribute)) {
		const { argument } = directiveKey(attribute);
		if (argument?.type === 'VIdentifier') {
			return argument.rawName;
		}
	}
	if (isVAttribute(attribute)) {
		return attribute.key.name;
	}
	return getAttributeName(sourceCode, attribute);
}

function getAttributeType(attribute: VueTemplateAttribute): string {
	if (isVDirective(attribute)) {
		return getDirectiveAttributeType(attribute);
	}
	return getStaticAttributeType(attribute);
}

function getDirectiveAttributeType(attribute: VueDirective): string {
	const key = directiveKey(attribute);
	if (isVBind(attribute)) {
		if (key.argument === null) {
			return ATTR.OTHER_DIRECTIVES;
		}
		if (isExplicitBooleanBind(attribute)) {
			return ATTR.ATTR_EXPLICIT_BOOL;
		}
		return ATTR.ATTR_DYNAMIC;
	}
	return getNamedDirectiveAttributeType(key.name.name);
}

function getGroupIndex(attribute: VueTemplateAttribute, attributePosition: Record<string, number>): number {
	const type = getAttributeType(attribute);
	return attributePosition[type] ?? Number.POSITIVE_INFINITY;
}

function getLeadingLayoutIndex(attribute: VueTemplateAttribute, pinnedStatic: readonly string[]): null | number {
	if (isVAttribute(attribute) && attribute.key.name === 'class') {
		return LEADING_CLASS;
	}
	if (isVBindArgument(attribute, 'class')) {
		return LEADING_CLASS_BIND;
	}
	if (isVAttribute(attribute) && attribute.key.name === 'style') {
		return LEADING_STYLE;
	}
	if (isVBindArgument(attribute, 'style')) {
		return LEADING_STYLE_BIND;
	}
	if (isVAttribute(attribute) && attribute.value) {
		const pinIndex = pinnedStatic.indexOf(attribute.key.name);
		if (pinIndex > 0) {
			return LEADING_PIN_BASE + pinIndex - 1;
		}
	}
	if (isComponentIs(attribute)) {
		return LEADING_PIN_BASE + pinnedStatic.length - 1;
	}
	return null;
}

function getNamedDirectiveAttributeType(name: string): string {
	switch (name) {
		case 'cloak':
		case 'else':
		case 'else-if':
		case 'if':
		case 'show':
			return ATTR.CONDITIONALS;
		case 'for':
			return ATTR.LIST_RENDERING;
		case 'html':
		case 'text':
			return ATTR.CONTENT;
		case 'is':
			return ATTR.COMPONENT_IS;
		case 'model':
			return ATTR.TWO_WAY_BINDING;
		case 'on':
			return ATTR.EVENTS;
		case 'once':
		case 'pre':
			return ATTR.RENDER_MODIFIERS;
		case 'slot':
			return ATTR.SLOT;
		default:
			return ATTR.OTHER_DIRECTIVES;
	}
}

function getSortTuple(attribute: VueTemplateAttribute, hasVFor: boolean, layout: SortLayoutContext): SortTuple {
	const leadingIndex = getLeadingLayoutIndex(attribute, layout.pinnedStatic);
	if (leadingIndex !== null) {
		return [0, leadingIndex];
	}

	if (isVFor(attribute)) {
		return [1, layout.listRenderingIndex, 0, ''];
	}

	if (isKeyAttribute(attribute) && hasVFor) {
		return [1, layout.listRenderingIndex, 1, ''];
	}

	const groupIndex = getGroupIndex(attribute, layout.attributePosition);

	if (isVBindObject(attribute)) {
		return [1, groupIndex, 0, 'v-bind'];
	}

	if (!layout.isAlphabeticalSort) {
		return [1, groupIndex, 2, ''];
	}

	const sortName = getAttributeSortName(layout.sourceCode, attribute);
	const bindTier = isVBind(attribute) ? 1 : 0;
	return [1, groupIndex, 1, sortName, bindTier];
}

function getStaticAttributeType(attribute: AST.VAttribute): string {
	const { name: propName } = attribute.key;
	switch (propName) {
		case 'id':
			return ATTR.GLOBAL;
		case 'is':
			return ATTR.COMPONENT_IS;
		case 'key':
		case 'ref':
			return ATTR.UNIQUE;
		case 'slot':
		case 'slot-scope':
			return ATTR.SLOT;
		default:
			if (isVShorthandBoolean(attribute)) {
				return ATTR.ATTR_SHORTHAND_BOOL;
			}
			return ATTR.ATTR_STATIC;
	}
}

function isComponentIs(attribute: VueTemplateAttribute): boolean {
	if (isVAttribute(attribute) && attribute.key.name === 'is') {
		return true;
	}
	if (isVDirective(attribute) && directiveKey(attribute).name.name === 'is') {
		return true;
	}
	return isVBindArgument(attribute, 'is');
}

function isExplicitBooleanBind(attribute: VueTemplateAttribute): boolean {
	if (!isVDirective(attribute) || !isVBind(attribute)) {
		return false;
	}
	const { argument } = directiveKey(attribute);
	if (argument?.type !== 'VIdentifier') {
		return false;
	}
	const { rawName } = argument;
	if (rawName === 'is') {
		return false;
	}
	if (EXPLICIT_BOOL_BIND_ARG_NAMES.has(rawName)) {
		return true;
	}
	return rawName.startsWith('is-');
}

function isKeyAttribute(attribute: VueTemplateAttribute): boolean {
	if (isVAttribute(attribute) && attribute.key.name === 'key') {
		return true;
	}
	if (!isVDirective(attribute) || !isVBind(attribute)) {
		return false;
	}
	const { argument } = directiveKey(attribute);
	return argument?.type === 'VIdentifier' && argument.name === 'key';
}

function isVAttribute(attribute: VueTemplateAttribute): attribute is AST.VAttribute {
	return !attribute.directive;
}

function isVBind(attribute: VueTemplateAttribute): attribute is VueDirective {
	return isVDirective(attribute) && isVBindName(attribute);
}

function isVBindArgument(attribute: VueTemplateAttribute, name: string): boolean {
	if (!isVDirective(attribute) || !isVBind(attribute)) {
		return false;
	}
	const { argument } = directiveKey(attribute);
	return argument?.type === 'VIdentifier' && argument.rawName === name;
}

function isVBindName(directive: VueDirective): boolean {
	return directiveKey(directive).name.name === 'bind';
}

function isVBindObject(attribute: VueTemplateAttribute): boolean {
	return isVDirective(attribute) && isVBind(attribute) && directiveKey(attribute).argument === null;
}

function isVDirective(attribute: VueTemplateAttribute): attribute is VueDirective {
	return attribute.directive;
}

function isVFor(attribute: VueTemplateAttribute): boolean {
	return isVDirective(attribute) && directiveKey(attribute).name.name === 'for';
}

function isVShorthandBoolean(attribute: VueTemplateAttribute): boolean {
	return isVAttribute(attribute) && !attribute.value;
}

function vueNodeText(sourceCode: SourceCode, node: VueTemplateAttribute): string {
	return sourceCode.getText(node as unknown as Parameters<SourceCode['getText']>[0]);
}

function vueSourceText(sourceCode: SourceCode, node: AST.VExpressionContainer | AST.VIdentifier): string {
	return sourceCode.getText(node as unknown as Parameters<SourceCode['getText']>[0]);
}

const templateAttributesOrderRule: Rule.RuleModule = {
	create(context) {
		if (!/\.vue$/u.test(context.filename)) {
			// mote-js templates arrive through the mote-js parser; the group ladder is its own.
			return /\.html$/u.test(context.filename) ? createMoteJsAttributesListener(context) : {};
		}

		const { sourceCode } = context;
		const parserServices = sourceCode.parserServices as undefined | VueParserServices;
		const defineTemplateBodyVisitor = parserServices?.defineTemplateBodyVisitor;
		if (typeof defineTemplateBodyVisitor !== 'function') {
			return {};
		}

		const rawOptions = (context.options[0] ?? {}) as Record<string, unknown>;
		const order = Array.isArray(rawOptions['order'])
			? (rawOptions['order'] as readonly AttrOrderItem[])
			: VUE_TEMPLATE_ATTRIBUTES_ORDER;
		const isAlphabeticalSort = typeof rawOptions['alphabetical'] === 'boolean' ? rawOptions['alphabetical'] : true;
		const pinnedStatic = Array.isArray(rawOptions['pinLeadingStatic'])
			? (rawOptions['pinLeadingStatic'] as readonly string[])
			: VUE_TEMPLATE_PINNED_STATIC;
		const attributePosition = buildAttributePositionMap(order);
		const listRenderingIndex = attributePosition[ATTR.LIST_RENDERING] ?? Number.POSITIVE_INFINITY;
		const sortLayout: SortLayoutContext = {
			attributePosition,
			isAlphabeticalSort,
			listRenderingIndex,
			pinnedStatic,
			sourceCode,
		};

		return defineTemplateBodyVisitor(
			{
				VStartTag(node: AST.VStartTag) {
					const { attributes } = node;
					if (attributes.length <= 1) {
						return;
					}

					const hasVFor = attributes.some(isVFor);

					const [firstAttrInOrder] = attributes;
					if (!firstAttrInOrder) {
						return;
					}
					let previous = firstAttrInOrder;
					for (let index = 1; index < attributes.length; index += 1) {
						const current = attributes[index];
						if (!current) {
							continue;
						}
						const previousTuple = getSortTuple(previous, hasVFor, sortLayout);
						const currentTuple = getSortTuple(current, hasVFor, sortLayout);
						if (compareSortTuple(currentTuple, previousTuple) < 0) {
							const currentLabel = getAttributeName(sourceCode, current);
							const previousLabel = getAttributeName(sourceCode, previous);
							context.report({
								data: {
									current: currentLabel,
									previous: previousLabel,
								},
								fix(fixer: Rule.RuleFixer) {
									const sorted = attributes.toSorted((left: VueTemplateAttribute, right: VueTemplateAttribute) => {
										const byTuple = compareSortTuple(
											getSortTuple(left, hasVFor, sortLayout),
											getSortTuple(right, hasVFor, sortLayout),
										);
										if (byTuple !== 0) {
											return byTuple;
										}
										return attributes.indexOf(left) - attributes.indexOf(right);
									});
									const firstAttr = attributes[0];
									const lastAttr = attributes.at(-1);
									if (!firstAttr || !lastAttr) {
										return null;
									}
									const [begin] = firstAttr.range;
									const [, end] = lastAttr.range;
									const gaps = attributes
										.slice(0, -1)
										.map((attr: VueTemplateAttribute, gapIndex: number) =>
											sourceCode.text.slice(attr.range[1], attributes[gapIndex + 1]?.range[0] ?? attr.range[1]),
										);
									const [sortedFirst, ...sortedRest] = sorted;
									if (!sortedFirst) {
										return null;
									}
									let text = vueNodeText(sourceCode, sortedFirst);
									for (const [attrIndex, sortedAttr] of sortedRest.entries()) {
										text += gaps[attrIndex] ?? ' ';
										text += vueNodeText(sourceCode, sortedAttr);
									}
									return fixer.replaceTextRange([begin, end], text);
								},
								messageId: 'expectedOrder',
								node: current,
							});
							return;
						}
						previous = current;
					}
				},
			},
			{},
		);
	},
	meta: {
		docs: {
			description:
				'Template attribute order (Vue: vue/attributes-order plus class/id/tag and :key right after v-for; mote-js: class → valued → boolean → data-* → m-* → events)',
		},
		fixable: 'code',
		messages: TEMPLATE_ATTR_MESSAGES,
		schema: [
			{
				additionalProperties: false,
				properties: {
					alphabetical: { type: 'boolean' },
					order: {
						items: {
							oneOf: [
								{
									enum: Object.values(ATTR),
								},
								{
									additionalItems: false,
									items: { enum: Object.values(ATTR) },
									type: 'array',
									uniqueItems: true,
								},
							],
						},
						type: 'array',
					},
					pinLeadingStatic: {
						items: { enum: ['class', 'id', 'tag'] },
						type: 'array',
						uniqueItems: true,
					},
				},
				type: 'object',
			},
		],
		type: 'layout',
	},
};

export { templateAttributesOrderRule, VUE_TEMPLATE_ATTRIBUTES_ORDER, VUE_TEMPLATE_PINNED_STATIC };
