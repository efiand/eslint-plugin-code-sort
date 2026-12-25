# eslint-plugin-code-sort

[![npm version](https://img.shields.io/npm/v/eslint-plugin-code-sort.svg)](https://www.npmjs.com/package/eslint-plugin-code-sort)
[![CI](https://github.com/efiand/eslint-plugin-code-sort/actions/workflows/ci.yml/badge.svg)](https://github.com/efiand/eslint-plugin-code-sort/actions/workflows/ci.yml)

Sorting rules for plain TS/JS modules and framework code blocks, built on the
framework-neutral `@mote-js/sort-core` engine. The engine ships the neutral canon
(`module-order`, `declaration-spacing`) that orders any script module; this
package publishes it and adds framework knowledge on top — the Svelte runes
ladder, the Vue `<script setup>` tables and template attribute groups — so the
`@mote-js/*` tooling keeps describing one framework (mote-js) and nothing else.
The design stays framework-agnostic: a framework joins as a script-order mode or
an attribute preset — mote-js joined as both: template attribute ordering
(`class` → valued → boolean → `data-*` → `m-*` → events) and the reactive rung
of component scripts.

## Rules

| Rule                           | Applies to                                     | Autofix | What it orders                                                                                                                                           |
| ------------------------------ | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `module-order`                 | Plain TS/JS modules                            | yes     | Declarations by the neutral canon: imports → types → constants → lets → executable code → functions → export tail                                        |
| `declaration-spacing`          | Plain TS/JS modules                            | yes     | Blank lines after imports, around multiline declarations and between ladder rungs                                                                        |
| `script-order`                 | Svelte 5 `<script>`, mote-js component scripts | no      | Declarations inside the block by the runes ladder or the mote-js reactive rung; needs `scriptRanks`                                                      |
| `script-setup-order`           | Vue `<script setup>`                           | no      | Script parts, alphabetical runs inside a part, "dependent declaration below"                                                                             |
| `template-attributes-order`    | Vue and mote-js template elements              | yes     | Vue: attributes by group, with `class`/`id` pinned first and `:key` right after `v-for`; mote-js: `class` → valued → boolean → `data-*` → `m-*` → events |
| `button-explicit-type`         | Svelte templates                               | no      | Every `<button>` declares an explicit `type`; spread attributes do not exempt it                                                                         |
| `dom-ref-null`                 | Svelte scripts                                 | no      | `bind:this` refs are `$state(null)` typed `T \| null`, never `T \| undefined`                                                                            |
| `no-irregular-whitespace-text` | Svelte templates                               | no      | Irregular whitespace in template text is flagged except NBSP (U+00A0)                                                                                    |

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

## mote-js preset

`eslint-plugin-code-sort/mote-js` exports `createMoteJsEslintStack()`: the layer for
a mote-js host — the template parser shipped by `@mote-js/eslint-plugin` for
`src/**/*.html`, the mote-js attribute order, and `code-sort/script-order` with the
`mote-js-component` ladder (`src/**/*.client.ts`). The plugin arrives as a dependency
of this package; the `minimatch` its template layer matches paths with comes from
`eslint`. The ladder beyond the reactive rung stays the neutral canon's job:
`module-order` from the `@mote-js` stack keeps ordering everything the mote-js mode
does not rank, so the two branches complement each other. The layer also allows a
thrown `Response` (`@typescript-eslint/only-throw-error`), because that is how a mote
handler answers a redirect, a 401 and a 404 — the exception belongs to the framework
contract, not to each host config. It states it over `**/*.ts` and names the
projectless shapes out (`**/*.d.ts`, `**/*.config.ts`, Markdown fences): a type-aware
rule reaching a file with no TypeScript program aborts the entire run instead of
reporting one file. So does the component module's `export default
{ props, … }`: the layer grants it to `mote/no-default-export` over its own script
glob, so the two bans that used to ride in the same `no-restricted-syntax` entry — an
inline `export const` and a top-level arrow — stay in force inside those very files.

```js
import { createMoteJsEslintStack } from 'eslint-plugin-code-sort/mote-js';

export default [...createMoteJsEslintStack()];
```

Both globs come from one option: `include` names the folders the mote modules
live in (`src` by default), and the layer builds `<scope>/**/*.html` for templates
and `<scope>/**/*.client.ts` for component scripts. An extension is not the
caller's choice — the framework reads a template only as `X.html` and derives
`X.client.ts` and `X.server.ts` from that same base name — so passing a folder
keeps the two halves of a module together. A workspace whose modules sit in
`packages/*/src` passes `include: '.'` to open the whole repository.

## Development

`@mote-js/sort-core` comes from the registry, so a clean checkout needs no sibling
repository.

```sh
pnpm install
pnpm build      # tsc declarations + rolldown bundle into dist/
pnpm pages      # GitHub Pages site into site/ (index.md, CHANGELOG.md, _config.yml)
pnpm lint       # conventions lint: ESLint, Markdown, Biome, typecheck
pnpm test       # vitest over src/**/tests/**/*.test.ts
pnpm typecheck  # tsc --noEmit
pnpm renew      # dependencies to latest, tool pins in configs, GitHub Actions
```

`eslint.config.js` imports the plugin from the built `./dist/index.js`, so run
`pnpm build` after changing `src/` and before `pnpm lint`. Details: **CONTRIBUTING.md**.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) (local file; the same path lives on
[GitHub Pages](https://efiand.github.io/eslint-plugin-code-sort/CHANGELOG.md)).

## License

MIT
