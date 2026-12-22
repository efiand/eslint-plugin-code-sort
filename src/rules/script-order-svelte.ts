import {
	checkProgram,
	checkScope,
	collectImportSources,
	ORDER_MESSAGES,
	SORT_RULE_PROPERTIES,
} from '@mote-js/sort-core';

import { MOTE_JS_COMPONENT_DEF } from '../mote-js/mote-js-modes.js';
import { VUE_DEF } from '../vue/vue-modes.js';

import type { SortRuleOptions } from '@mote-js/sort-core';
import type { TSESTree } from '@typescript-eslint/utils';
import type { Rule } from 'eslint';
import type { Node } from 'estree';

type SvelteScriptElement = {
	/** svelte-eslint-parser exposes the script statements directly as an array, not as a `Program`. */
	body?: Node[];
};

/** The engine options plus the ladder this rule switches on. */
type SvelteScriptOrderOptions = SortRuleOptions & { scriptRanks?: string };

function rungIndex(node: Node): number {
	const kind = node.type as string;
	if (kind === 'ImportDeclaration') {
		return 0;
	}
	if (kind === 'FunctionDeclaration') {
		return 4;
	}
	if (kind === 'ExpressionStatement') {
		return 5;
	}
	if (kind === 'VariableDeclaration' && 'declarations' in node) {
		const first = node.declarations[0]?.id;
		const text = first?.type === 'Identifier' ? first.name : '';
		if (/^\$props|\$state|\$derived|\$effect|\$bindable/u.test(text)) {
			return 2;
		}
		return 3;
	}
	if (kind === 'TSTypeAliasDeclaration' || kind === 'TSInterfaceDeclaration') {
		return 1;
	}
	return -1;
}

const svelteScriptOrderRule: Rule.RuleModule = {
	create(context) {
		const options = (context.options[0] ?? {}) as SvelteScriptOrderOptions;
		if (options.scriptRanks === 'mote-js-component') {
			return {
				Program(node) {
					const program = node as unknown as TSESTree.Program;
					// Cast through unknown: the two checkouts install different @typescript-eslint/types
					// versions, so structural compatibility of TSESTree nodes across installs is not provable.
					checkProgram(program, context, MOTE_JS_COMPONENT_DEF, {
						...options,
						isSpacingRuleEnabled: false,
					});
				},
			};
		}
		return {
			SvelteScriptElement(node: Node & SvelteScriptElement) {
				const statements = node.body;
				if (!statements?.length) {
					return;
				}
				// The runes ladder is what this rule adds over the engine, so without it the rule
				// has no opinion and stays quiet.
				if (options.scriptRanks !== 'svelte-runes') {
					return;
				}
				const body = statements as unknown as TSESTree.Node[];
				const imports = collectImportSources(body);
				// Cast through unknown: the two checkouts install different @typescript-eslint/types
				// versions, so structural compatibility of TSESTree nodes across installs is not provable.
				checkScope(body, context, imports, VUE_DEF, {
					...options,
					isSpacingRuleEnabled: false,
				});
				let lastRung = -1;
				for (const stmt of statements) {
					const rung = rungIndex(stmt);
					if (rung < 0) {
						continue;
					}
					if (rung < lastRung) {
						context.report({
							messageId: 'outOfOrder',
							node: stmt,
						});
					}
					lastRung = rung;
				}
			},
		};
	},
	meta: {
		docs: {
			description: 'Script declaration order: the Svelte 5 runes ladder or the mote-js component reactive rung.',
		},
		// The engine reports by messageId, so its table has to be declared here as well.
		messages: {
			...ORDER_MESSAGES,
			outOfOrder: 'Declaration rung out of order (expected the Svelte runes ladder).',
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					...SORT_RULE_PROPERTIES,
					scriptRanks: { enum: ['mote-js-component', 'svelte-runes'], type: 'string' },
				},
				type: 'object',
			},
		],
		type: 'layout',
	},
};

export { svelteScriptOrderRule };
