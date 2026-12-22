# AGENTS

## What this repository is

One npm package: `eslint-plugin-code-sort`. One `package.json` at the repo root,
no workspaces, no docs site, no sibling convention packages. The package ships
framework sorting rules for ESLint and owns every piece of framework knowledge
in the lint stack.

- `src/plugin.ts` — plugin surface: rule ids are listed key by key.
- `src/rules/` — Svelte/mote-js script order, Vue and mote-js template attribute order.
- `src/mote-js/` — mote-js template parser (`mote-js-parser.ts`), attribute groups
  (`mote-js-template-order.ts`), the `mote-js-component` mode (`mote-js-modes.ts`) and the
  `./mote-js` preset stack (`mote-js-stack.ts`).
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

Dependency direction is one-way: sorter → `@mote-js/sort-core`. The engine is a
factory: `createScriptOrderEngine(modes, { defaultMode })` receives every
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

## Chicken-and-egg roadmap

`@mote-js/sort-core` is consumed through
`link:../../../mote-js/packages/sort-core`, so `pnpm install` needs the sibling
`mote-js` checkout present and built. The publication order is fixed:

1. Publish `@mote-js/sort-core` from `mote-js`.
2. Switch this manifest's dependency to a registry range and publish this package
   with no lint tooling attached. `publish-npm.yml` blocks a publish while any
   dependency uses a local protocol.
3. Adopt `eslint-plugin-code-sort` inside `mote-js` and configure its tooling.
4. Restore self-linting: `eslint.config.js`, `biome.json`, `stylelint.config.js`,
   `nano-staged.js` wait in `tmp/parked-lint/` until `@mote-js/conventions` is
   published, then come back as devDependencies and re-enter CI.
5. Release a couple of versions where both repositories reference each other's
   mature registry copies.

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
surface assertions on the plugin object. `pnpm test` resolves `@mote-js/sort-core`
through a `vitest.config.js` alias onto `mote-js` sources, so no engine build is
needed to run tests. `describe` / `it` titles in Russian.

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
