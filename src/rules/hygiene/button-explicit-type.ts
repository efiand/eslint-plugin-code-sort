import type { Rule } from 'eslint';
import type { Node } from 'estree';

type SvelteKeyLike = {
	/** A plain attribute keeps the name as a string; a directive nests it one level deeper. */
	name?: string | { name?: string };
};

type SvelteAttrLike = {
	key?: SvelteKeyLike;
	type?: string;
};

type SvelteElementLike = {
	/** The element name is an `SvelteName` node, not a bare string. */
	name?: { name?: string };
	startTag?: { attributes?: SvelteAttrLike[] };
	type?: string;
};

/** The `type` name in both spellings: `type="button"` attribute and `bind:type` directive. */
function isTypeNameKey(key: SvelteKeyLike | undefined): boolean {
	const name = key?.name;
	return name === 'type' || (typeof name === 'object' && name?.name === 'type');
}

/** `svelte/button-has-type` skips nodes with spread attributes; this rule closes that gap. */
function hasExplicitType(attributes: NonNullable<NonNullable<SvelteElementLike['startTag']>['attributes']>): boolean {
	return attributes.some((attr) => isTypeNameKey(attr.key));
}

const buttonExplicitTypeRule: Rule.RuleModule = {
	create(context) {
		return {
			SvelteElement(node: Node & SvelteElementLike) {
				if (node.name?.name !== 'button') {
					return;
				}
				const attributes = node.startTag?.attributes ?? [];
				if (hasExplicitType(attributes)) {
					return;
				}
				context.report({
					messageId: 'missingType',
					node,
				});
			},
		};
	},
	meta: {
		docs: {
			description:
				"Every <button> declares an explicit type; wrapper components forwarding {...rest} destructure type = 'button' from props and bind it on the element.",
		},
		messages: {
			missingType:
				'<button> must declare an explicit type (type="button", {type}, or bind:type). Spread attributes do not exempt the node; a wrapper component must destructure `type = \'button\'` from its props and bind it.',
		},
		schema: [],
		type: 'problem',
	},
};

export { buttonExplicitTypeRule };
