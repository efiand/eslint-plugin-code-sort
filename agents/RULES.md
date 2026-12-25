## CODE-SORT — Repository-Local Rules

This file is the local half of `AGENTS.md`: `pnpm agents` (`conventions setup-agents`) concatenates it under
the shared `agents/RULES.md` of `@mote-js/conventions`. It records only what is true inside this repository
and nowhere else.

### What this repository is

One npm package: `eslint-plugin-code-sort`. One `package.json` at the repo root, no workspaces, no docs site,
no sibling convention packages. The package ships framework sorting rules for ESLint: sorting knowledge stays
here, while the mote-js template parser and the boolean attribute dictionary come from
`@mote-js/eslint-plugin`.

- `src/plugin.ts` — plugin surface: rule ids are listed key by key.
- `src/version.ts` — plugin name and version literals; `src/tests/version.test.ts` fails when they drift from
  `package.json`, so raising a version updates both files and `CHANGELOG.md` in one change.
- `src/rules/` — `declaration-spacing`, `module-order`, `script-order-svelte`, `template-attributes-order`,
  plus `hygiene/` (`button-explicit-type`, `dom-ref-null`, `no-irregular-whitespace-text`).
- `src/mote-js/` — attribute groups (`mote-js-template-order.ts`), the `mote-js-component` mode
  (`mote-js-modes.ts`) and the `./mote-js` preset stack (`mote-js-stack.ts`); the template parser and
  `BOOLEAN_SORT_ATTRIBUTE_PATTERN` are consumed from `@mote-js/eslint-plugin`.
- `src/vue/` — Vue tables (`vue-modes.ts`) and the `<script setup>` rule built on the engine factory
  (`vue-plugin.ts`).
- `src/svelte-stack.ts` — `eslint-plugin-code-sort/svelte` preset, a separate bundle entry;
  `src/svelte-sort-attributes.ts` — the `svelte/sort-attributes` config factory.
- `src/**/tests/` — Vitest suites, `*.test.ts` only, one flat folder next to the modules it covers: a suite
  carries the name of the module beside it (`src/rules/tests/module-order.test.ts`) or of its own directory
  (`src/rules/hygiene/tests/hygiene.test.ts`). No `tests/` at the repo root, no `__tests__/`.
- `bin/build.js` — the bundle parameters (`entry`, `external`, `cleanOutDir`); the pipeline itself is the
  `./rolldown` export of `@mote-js/conventions`, and `conventions build-pages` renders the GitHub Pages source
  into `site/`, a separate step that never enters the npm artifact (`files` ships `dist/` only).

### Boundary invariant

`@mote-js/*` describes mote-js only. Svelte and Vue must never appear in that repository — not in sources,
manifests, configs, tests, or shipped docs. Grepping `svelte|vue` over `mote-js/packages/*/src` is the check;
regenerated `dist/` output is excluded.

Dependency direction is one-way: sorter → `@mote-js/sort-core` (script-order engine) and sorter →
`@mote-js/eslint-plugin` (mote-js template parser, boolean attribute dictionary). The engine is a factory:
`createScriptOrderEngine(modes, { defaultMode })` receives every framework recognizer through
`ScriptOrderModeDef` descriptors. Supporting a new framework means adding a descriptor here
(`src/<framework>/<framework>-modes.ts`), never editing the engine.

Two consequences that have already caused bugs:

- **Never spread an engine object.** `...engine.rules` re-imports framework rules into a clean package.
  Register rule ids explicitly.
- **Two installs, two type versions.** `@typescript-eslint/types` differs between this checkout and
  `mote-js`, so structural assignability of `TSESTree` nodes cannot be proven across the boundary. Cast
  through `unknown` at the call site and say why in a comment.

A new subpath export (`./svelte`, `./mote-js`, …) is a public contract: it needs an `exports` entry with
`types`, a line in `CHANGELOG.md` and a section on the docs site.

### Thin configs

`eslint.config.js`, `biome.json`, `nano-staged.js`, `tsconfig.json` and `vitest.config.js` stay thin imports of
`@mote-js/conventions`, which owns the rules, the plugins and the ignore layer — the ESLint stack reads
`.gitignore` and turns `code-sort/module-order` and `code-sort/declaration-spacing` on itself, so a generated
folder never reappears in a lint config and the ordering rules need no local entry. `bin/`, the root configs
and `nano-staged.js` are linted like any other source. The repository consumes the composer and never
re-declares a rule set of its own; the only local content left in `eslint.config.js` is the plugin registration
aimed at `./dist/index.js`, so the self-check reads the working tree instead of the published copy. That last
point is why `pnpm build` runs before `pnpm lint` on a clean checkout.

`.vscode/settings.json` and `.vscode/extensions.json` are converged by `conventions setup-vscode`, which
`prepare` runs on every install, so the editor layer stays a projection of what `@mote-js/conventions` ships:
the repository hand-writes only what those layers do not name — a formatter for a framework it does not have,
a vendored schema — and never forks the Biome, ESLint or Markdownlint keys.

`.nvmrc` arrives the same way, from the pin `@mote-js/conventions` ships (`./nvmrc`); the command reports a
manifest whose `engines.node` names another major rather than rewriting the range, which stays this package's
own support declaration. The file stays committed — CI reads it before the install that runs the hook — and
both workflows assert that committed copy right after it (`conventions setup-nvmrc`, then
`git diff --exit-code -- .nvmrc`), so a pin raised upstream turns a stale commit red instead of building on a
Node this release no longer supports.

The build mechanics are shared the same way: `bin/build.js` names the entries and the externals, the package
runs the passes. `pnpm pages` is `conventions build-pages`, which takes the Jekyll front matter from the `site`
block of the manifest instead of a repository script repeating it — a local copy of either pipeline is what
lets a repository drift from the family.

### Dependency state

`@mote-js/sort-core` and `@mote-js/eslint-plugin` are registry dependencies pinned exactly, so `pnpm install`
and CI need no sibling `mote-js` checkout; the sibling container consumes this package from the registry too.
The composer lives in the mote-js monorepo and is never mirrored here. `pnpm build` needs the installed
`@mote-js/conventions` for its builder, plus the `rolldown` and `typescript` it declares as optional peers —
all three are already in `devDependencies`.

`.npmrc` carries `save-exact=true`, so a bump writes a bare version and `conventions renew` keeps the manifest
in that shape; `pnpm-workspace.yaml` sets `minimumReleaseAge: 0` — a package published minutes ago has to
install today, and the exact pins plus the publish gate carry the supply-chain control. The gate that remains
is `publish-npm.yml`, which blocks a publish while any dependency uses a local protocol.

CI installs pnpm through `pnpm/action-setup` with an explicit major; `conventions renew` raises that major to
the locally installed one and never lowers it, so CI runs the same pnpm that wrote the lockfile.

### Code style

- TypeScript strict, `NodeNext` module resolution, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`,
  target `ES2024`.
- Relative imports carry the `.js` extension (NodeNext runtime resolution), even for `.ts` sources — unlike
  the extensionless `bundler` resolution the shared contract assumes.
- Indentation is tabs (`.editorconfig`, with `md` and `yml` aside), which Biome reads through
  `useEditorconfig`; LF endings via `.editorconfig` and `.gitattributes`.
- Comment prose in Russian; identifiers, commands and rule ids stay in original form. JSDoc in TypeScript
  holds descriptions only; in plain JS (`bin/**`) it carries the types, since `bin/` sits outside
  `tsconfig.json`.

### Testing

Vitest over `src/**/tests/*.test.ts` — ESLint `RuleTester` cases plus surface assertions on the
plugin object. The engine resolves from the installed `@mote-js/sort-core`; `vitest.config.js` carries no
alias. `describe` / `it` titles in Russian.

### Workflow

- The user runs every state-changing Git command and every gate (`pnpm install`, `pnpm build`, `pnpm lint`,
  `pnpm test`). Do not stage, commit, push or reset.
- `AGENTS.md` is gitignored and rebuilt by `pnpm agents`; edit `agents/RULES.md` — or the shared source in the
  mote-js monorepo — never the artifact.
- One-off scripts and drafts go to `tmp/` only; it is gitignored.
- Agent instruction files, including this one, stay in English; user-facing replies are in Russian.

### Anti-patterns

- Adding a framework recognizer, a `.svelte`/`.vue` glob or a parser import to `mote-js`.
- Top-level `const fn = () => {}` in `src/**`.
- `eslint-disable`, new `'off'` entries, `ignores` entries or tsconfig loosening whose only purpose is to
  silence a diagnostic — fix the code, or scope the exception in the config with a comment.
- Publishing while a dependency still points at a local path.
