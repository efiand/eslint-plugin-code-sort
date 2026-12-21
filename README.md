# eslint-plugin-code-sort

Sorting rules for framework code blocks, built on the framework-neutral
`@mote-js/sort-core` engine. All framework knowledge — the Svelte runes ladder,
the Vue `<script setup>` tables, template attribute groups — lives in this
package, so the `@mote-js/*` tooling keeps describing one framework (mote-js)
and nothing else.

## Rules

| Rule                           | Applies to            | Autofix | What it orders                                                                                                    |
| ------------------------------ | --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `module-order`                 | Plain TS/JS modules   | yes     | Declarations by the neutral canon: imports → types → constants → lets → executable code → functions → export tail |
| `declaration-spacing`          | Plain TS/JS modules   | yes     | Blank lines after imports, around multiline declarations and between ladder rungs                                 |
| `script-order`                 | Svelte 5 `<script>`   | no      | Declarations inside the block by the runes ladder; needs `scriptRanks`                                            |
| `script-setup-order`           | Vue `<script setup>`  | no      | Script parts, alphabetical runs inside a part, "dependent declaration below"                                      |
| `template-attributes-order`    | Vue template elements | yes     | Attributes by group, with `class`/`id` pinned first and `:key` right after `v-for`                                |
| `button-explicit-type`         | Svelte templates      | no      | Every `<button>` declares an explicit `type`; spread attributes do not exempt it                                  |
| `dom-ref-null`                 | Svelte scripts        | no      | `bind:this` refs are `$state(null)` typed `T                                                                      | null`, never `T | undefined` |
| `no-irregular-whitespace-text` | Svelte templates      | no      | Irregular whitespace in template text is flagged except NBSP (U+00A0)                                             |

The ordering rules are `layout` type: they report position, never semantics. The
hygiene rules are `problem` type.

## Install

```sh
pnpm add -D eslint-plugin-code-sort
```

`eslint`, `@typescript-eslint/utils`, `typescript` and `typescript-eslint` are
peer dependencies and come with the host ESLint setup.

## Usage

```js
import codeSort from 'eslint-plugin-code-sort';

export default [
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vueParser },
    plugins: { 'code-sort': codeSort },
    rules: {
      'code-sort/script-setup-order': 'error',
      'code-sort/template-attributes-order': 'error',
    },
  },
];
```

## Svelte preset

`eslint-plugin-code-sort/svelte` exports `createSvelteEslintStack()`: the extra
layer for a Svelte host — parser and language blocks, `eslint-plugin-svelte`
recommended rules, and `code-sort/script-order` with the `svelte-runes` ladder.
It assumes the host already layered the `@mote-js` stack on top, because it
reuses rule ids from the `mote/*` and `unicorn/*` namespaces that stack registers.

```js
import { createSvelteEslintStack } from 'eslint-plugin-code-sort/svelte';

export default [...createSvelteEslintStack()];
```

`eslint-plugin-svelte` and `svelte` are optional peers, required only when this
subpath is imported.

## Development

The package consumes `@mote-js/sort-core` as a `link:` to a sibling `mote-js`
checkout, so the engine must be built there first.

```sh
pnpm install
pnpm build      # tsc declarations + rolldown bundle into build/
pnpm test       # vitest, resolves the engine straight from mote-js sources
pnpm typecheck
```

## License

MIT
