import { checkProgram, ORDER_MESSAGES, SORT_RULE_PROPERTIES } from '@mote-js/sort-core';

import { VUE_DEF } from './vue-modes.js';

import type { ScriptOrderRuleContext, SortRuleOptions } from '@mote-js/sort-core';
import type { TSESTree } from '@typescript-eslint/utils';
import type { Rule } from 'eslint';

function parseScriptSetupOptions(context: ScriptOrderRuleContext): SortRuleOptions {
	const [ruleOptions] = context.options as readonly unknown[];
	return typeof ruleOptions === 'object' && ruleOptions !== null ? (ruleOptions as SortRuleOptions) : {};
}

// Detecting <script setup> is framework knowledge, so this rule lives in the
// sorter rather than in the framework-neutral @mote-js/sort-core factory.
const scriptSetupOrderRule: Rule.RuleModule = {
	create(context: ScriptOrderRuleContext) {
		const ruleOptions = parseScriptSetupOptions(context);
		return {
			Program(node) {
				const program = node as unknown as TSESTree.Program;
				if (program.parent) {
					return;
				}
				if (/\.(?:mjs|c?ts)$/u.test(context.filename)) {
					return;
				}
				if (!/<script\b[^>]*\bsetup\b/u.test(context.sourceCode.getText())) {
					return;
				}
				// Cast through unknown: the two checkouts install different @typescript-eslint/types
				// versions, so structural compatibility of TSESTree nodes across installs is not provable.
				checkProgram(program as unknown as never, context, VUE_DEF, {
					...ruleOptions,
					isSpacingRuleEnabled: false,
				});
			},
		};
	},
	meta: {
		docs: {
			description: 'Part order, alphabetical order and dependent-after-dependency in <script setup> (vue.md)',
		},
		messages: ORDER_MESSAGES,
		schema: [
			{
				additionalProperties: false,
				properties: { ...SORT_RULE_PROPERTIES },
				type: 'object',
			},
		],
		type: 'layout',
	},
};

export { scriptSetupOrderRule };
