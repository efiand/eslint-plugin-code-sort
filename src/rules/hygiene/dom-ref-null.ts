import type { Rule } from 'eslint';
import type { Node } from 'estree';

type CallExpressionLike = {
	arguments?: WalkableNode[];
	callee?: { name?: string; object?: IdentifierLike; property?: IdentifierLike; type?: string };
	type?: string;
};

type IdentifierLike = { name?: string; type?: string };

type SvelteDirectiveThisLike = {
	/** `bind:this={buttonElement}` arrives as a directive; the referenced identifier stays in `expression`. */
	expression?: { name?: string; type?: string };
	key?: { name?: { name?: string } };
	type?: string;
};

type VariableDeclaratorLike = {
	/** The TS annotation hangs on the identifier, not on the declarator itself. */
	id?: { name?: string; typeAnnotation?: { typeAnnotation?: WalkableNode } };
	init?: WalkableNode;
	type?: string;
};

type WalkableNode = Record<string, unknown> & { type?: string };

const SKIP_KEYS = new Set(['loc', 'parent', 'range', 'tokens']);

const domRefNullRule: Rule.RuleModule = {
	create(context) {
		return {
			'Program:exit'(node: Node & { parent?: Node | null }) {
				if (node.parent) {
					return;
				}
				const root = node as unknown as WalkableNode;
				const targets = collectBindThisTargets(root);
				if (targets.size === 0) {
					return;
				}
				for (const declarator of collectRefDeclarators(root, targets)) {
					if (!isNullStateInit(declarator.init)) {
						context.report({ messageId: 'badInit', node: declarator as unknown as Node });
					}
					const keywords = new Set<string>();
					collectTypeKeywords(declarator.id?.typeAnnotation?.typeAnnotation, keywords);
					if (!keywords.has('TSNullKeyword') || keywords.has('TSUndefinedKeyword')) {
						context.report({ messageId: 'badType', node: declarator as unknown as Node });
					}
				}
			},
		};
	},
	meta: {
		docs: { description: 'DOM refs bound with bind:this are $state(null) typed T | null, never T | undefined.' },
		messages: {
			badInit: 'DOM refs bound with bind:this must be initialized with $state(null) or $state.raw(null).',
			badType:
				'DOM refs bound with bind:this must be typed T | null, never T | undefined — Svelte writes null on unmount and DOM APIs return null for absent nodes.',
		},
		schema: [],
		type: 'problem',
	},
};

/** The `bind:this={x}` targets collected from the whole document (template + script). */
function collectBindThisTargets(root: WalkableNode): Set<string> {
	const targets = new Set<string>();
	walkAst(root, (node) => {
		if (node.type !== 'SvelteDirective') {
			return;
		}
		const directive = node as unknown as SvelteDirectiveThisLike;
		if (directive.key?.name?.name !== 'this') {
			return;
		}
		const { expression } = directive;
		if (expression?.type === 'Identifier' && expression.name) {
			targets.add(expression.name);
		}
	});
	return targets;
}

/** Declarators whose identifier is one of the `bind:this` targets. */
function collectRefDeclarators(root: WalkableNode, targets: Set<string>): Array<VariableDeclaratorLike> {
	const declarators: Array<VariableDeclaratorLike> = [];
	walkAst(root, (node) => {
		if (node.type !== 'VariableDeclarator') {
			return;
		}
		const declarator = node as unknown as VariableDeclaratorLike;
		if (declarator.id?.name && targets.has(declarator.id.name)) {
			declarators.push(declarator);
		}
	});
	return declarators;
}

function collectTypeKeywords(annotation: undefined | WalkableNode, keywords: Set<string>): void {
	walkAst(annotation, (node) => {
		if (node.type === 'TSNullKeyword' || node.type === 'TSUndefinedKeyword') {
			keywords.add(node.type);
		}
	});
}

function isNullStateInit(init: undefined | WalkableNode): boolean {
	const call = init as unknown as CallExpressionLike | undefined;
	if (call?.type !== 'CallExpression' || !isStateCallee(call.callee)) {
		return false;
	}
	const [firstArg] = call.arguments ?? [];
	return firstArg?.type === 'Literal' && firstArg.value === null;
}

/** Callee of the two calls a bound ref may carry: `$state` itself and `$state.raw`. */
function isStateCallee(callee: CallExpressionLike['callee']): boolean {
	if (callee?.type === 'Identifier') {
		return callee.name === '$state';
	}
	return (
		callee?.type === 'MemberExpression' &&
		callee.object?.type === 'Identifier' &&
		callee.object.name === '$state' &&
		callee.property?.type === 'Identifier' &&
		callee.property.name === 'raw'
	);
}

function walkAst(node: unknown, visit: (candidate: WalkableNode) => void): void {
	if (Array.isArray(node)) {
		for (const item of node) {
			walkAst(item, visit);
		}
		return;
	}
	if (node === null || typeof node !== 'object') {
		return;
	}
	const candidate = node as WalkableNode;
	visit(candidate);
	for (const [key, value] of Object.entries(candidate)) {
		if (SKIP_KEYS.has(key)) {
			continue;
		}
		walkAst(value, visit);
	}
}

export { domRefNullRule };
