import { plugin } from './plugin.js';

export { createSvelteSortAttributesConfig } from './svelte-sort-attributes.js';

// Публичный контракт пакета — default-экспорт (`import codeSort from 'eslint-plugin-code-sort'`), но
// объявление остаётся именованным: `export { … as default }` тот же канал, что не ломает канон модулей.
export { plugin as default };
