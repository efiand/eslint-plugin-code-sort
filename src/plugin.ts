import { declarationSpacingRule } from './rules/declaration-spacing.js';
import { buttonExplicitTypeRule } from './rules/hygiene/button-explicit-type.js';
import { domRefNullRule } from './rules/hygiene/dom-ref-null.js';
import { noIrregularWhitespaceTextRule } from './rules/hygiene/no-irregular-whitespace-text.js';
import { moduleOrderRule } from './rules/module-order.js';
import { svelteScriptOrderRule } from './rules/script-order-svelte.js';
import { templateAttributesOrderRule } from './rules/template-attributes-order.js';
import { CODE_SORT_PLUGIN_NAME, CODE_SORT_PLUGIN_VERSION } from './version.js';
import { scriptSetupOrderRule } from './vue/vue-plugin.js';

import type { ESLint } from 'eslint';

const plugin: ESLint.Plugin = {
	meta: {
		name: CODE_SORT_PLUGIN_NAME,
		version: CODE_SORT_PLUGIN_VERSION,
	},
	rules: {
		'button-explicit-type': buttonExplicitTypeRule,
		'declaration-spacing': declarationSpacingRule,
		'dom-ref-null': domRefNullRule,
		'module-order': moduleOrderRule,
		'no-irregular-whitespace-text': noIrregularWhitespaceTextRule,
		'script-order': svelteScriptOrderRule,
		'script-setup-order': scriptSetupOrderRule,
		'template-attributes-order': templateAttributesOrderRule,
	},
};

export default plugin;
