# AGENTS

## What this repository is

One npm package: `eslint-plugin-code-sort`. One `package.json` at the repo root,
no workspaces, no docs site, no sibling convention packages. The package ships
framework sorting rules for ESLint: sorting knowledge stays here, while the mote-js
template parser and the boolean attribute dictionary come from `@mote-js/eslint-plugin`.

- `src/plugin.ts` — plugin surface: rule ids are listed key by key.
- `src/version.ts` — plugin name and version literals; `tests/version.test.ts`
  fails when they drift from `package.json`.
- `src/rules/` — `declaration-spacing`, `module-order`, `script-order-svelte`,
  `template-attributes-order`, plus `hygiene/` (`button-explicit-type`,
  `dom-ref-null`, `no-irregular-whitespace-text`).
- `src/mote-js/` — attribute groups (`mote-js-template-order.ts`), the `mote-js-component`
  mode (`mote-js-modes.ts`) and the `./mote-js` preset stack (`mote-js-stack.ts`). The
  template parser and `BOOLEAN_SORT_ATTRIBUTE_PATTERN` are consumed from `@mote-js/eslint-plugin`.
- `src/vue/` — Vue tables (`vue-modes.ts`) and the `<script setup>` rule built on
  the engine factory (`vue-plugin.ts`).
- `src/svelte-stack.ts` — `eslint-plugin-code-sort/svelte` preset, a separate
  bundle entry.
- `src/svelte-sort-attributes.ts` — `svelte/sort-attributes` config factory.
- `tests/` — Vitest suites, `*.test.ts` only.
- `bin/build.js` + `bin/rolldown/build-package.mjs` — tsc declarations, then a
  rolldown ESM bundle into `build/`.

## Boundary invariant

`@mote-js/*` describes mote-js only. Svelte and Vue must never appear in that
repository — not in sources, manifests, configs, tests, or shipped docs. Grep
`svelte|vue` over `mote-js/packages/*/src` is the check; regenerated `build/`
output is excluded.

Dependency direction is one-way: sorter → `@mote-js/sort-core` (script-order engine) and
sorter → `@mote-js/eslint-plugin` (mote-js template parser, boolean attribute dictionary).
The engine is a factory: `createScriptOrderEngine(modes, { defaultMode })` receives every
framework recognizer through `ScriptOrderModeDef` descriptors. Supporting a new
framework means adding a descriptor here (`src/<framework>/<framework>-modes.ts`),
never editing the engine.

Two consequences that have already caused bugs:

- **Never spread an engine object.** `...engine.rules` re-imports framework rules
  into a clean package. Register rule ids explicitly.
- **Two installs, two type versions.** `@typescript-eslint/types` differs between
  this checkout and `mote-js`, so structural assignability of `TSESTree` nodes
  cannot be proven across the boundary. Cast through `unknown` at the call site
  and say why in a comment.

## Dependency state

`@mote-js/sort-core` is a registry dependency, pinned exactly in `dependencies`,
so `pnpm install` and CI need no sibling `mote-js` checkout. The sibling `mote-js`
container consumes this package from the registry as well (`eslint-plugin-code-sort`
in its `devDependencies`). Self-linting is live at the repo root and runs through the
`@mote-js/conventions` CLI: `pnpm lint` is `conventions lint` — ESLint, Markdownlint,
Biome last, then typecheck; `biome.json` extends `@mote-js/conventions/biome`; the
Markdown rules come from the config that package ships. CI runs `pnpm build`,
`pnpm lint`, `pnpm test`; husky with `nano-staged.js` covers staged files.

The gate that remains: `publish-npm.yml` blocks a publish while any dependency
uses a local protocol.

Versions pin exactly: `.npmrc` carries `save-exact=true`, so a bump writes a bare version
and `conventions renew` keeps the manifest in that shape.

CI installs pnpm through `pnpm/action-setup` with an explicit major. `conventions renew`
raises that major to the locally installed one and never lowers it, so CI runs the same
pnpm that wrote the lockfile.

## Code style

- TypeScript strict, `NodeNext` module resolution, `verbatimModuleSyntax`,
  `noUncheckedIndexedAccess`, target `ES2024`. `type` over `interface`.
- Relative imports carry the `.js` extension (NodeNext runtime resolution), even
  for `.ts` sources.
- Tabs, LF endings (`.editorconfig`, `.gitattributes`), UTF-8.
- Comment prose in Russian; identifiers, commands, and rule ids stay in original
  form. JSDoc in TypeScript holds descriptions only; in plain JS (`bin/**`) it
  carries the types.
- Module order of the repo's own sources: imports → types → constants (UPPER_SNAKE
  first, then camelCase) → let → executable → functions (declarations, never
  top-level arrow consts) → a single `export { … }` block at the end.
- Verb-first function names (`parseScriptSetupOptions`), plurals for collections
  (`EXPOSE_NAMES`), `_` prefix for unused bindings.
- Typographic characters (`«»`, NBSP, em dash) as literals, not escapes.

## Testing

Vitest, `tests/*.test.ts` at the repo root — ESLint `RuleTester` cases plus
surface assertions on the plugin object. The engine resolves from the installed
`@mote-js/sort-core`; `vitest.config.js` carries no alias. `describe` / `it`
titles in Russian.

## Workflow

- The user runs every state-changing Git command and every gate (`pnpm install`,
  `pnpm build`, `pnpm test`). Do not stage, commit, push, or reset.
- One-off scripts and drafts go to `tmp/` only; it is gitignored.
- Agent instruction files, including this one, stay in English. User-facing
  replies are in Russian.

## Anti-patterns

- Adding a framework recognizer, `.svelte`/`.vue` glob, or parser import to
  `mote-js`.
- Top-level `const fn = () => {}` in `src/**`.
- `eslint-disable`, new `'off'` entries, or tsconfig loosening whose only purpose
  is to silence a diagnostic — fix the code, or scope the exception in config with
  a comment.
- Publishing while a dependency still points at a local path.
