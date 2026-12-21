import { createScriptOrderEngine, UPPER_CAMEL_EXPORT_DEF, UPPER_CAMEL_EXPORT_ID } from '@mote-js/sort-core';

import type { Rule } from 'eslint';

/**
 * The neutral canon face of the engine: `module-order` ranks plain TS/JS modules
 * (imports → types → constants → lets → executable code → functions → export tail).
 * Framework hosts inject their own mode defs through `createScriptOrderEngine(modes)`.
 */
const engine = createScriptOrderEngine({ [UPPER_CAMEL_EXPORT_ID]: UPPER_CAMEL_EXPORT_DEF });

// The bridge through `unknown` is the price of one rule set serving two type worlds:
// the engine walks `TSESTree` nodes, while ESLint's own `RuleModule` describes estree.
const moduleOrderRule = engine.rules['module-order'] as unknown as Rule.RuleModule;

export { moduleOrderRule };
