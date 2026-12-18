import { svelteScriptOrderRule } from './rules/script-order-svelte.js';
import { templateAttributesOrderRule } from './rules/template-attributes-order.js';
import { scriptSetupOrderRule } from './vue/vue-plugin.js';

import type { ESLint } from 'eslint';

const plugin: ESLint.Plugin = {
	meta: {
		name: 'eslint-plugin-code-sort',
		version: '0.1.0',
	},
	rules: {
		'script-order': svelteScriptOrderRule,
		'script-setup-order': scriptSetupOrderRule,
		'template-attributes-order': templateAttributesOrderRule,
	},
};

export default plugin;
