# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versions follow [SemVer](https://semver.org/).

## [0.4.4] - 2026-12-22

### Changed

- The mote-js template parser now ships in `@mote-js/eslint-plugin` (0.4.0): this repository drops
  `src/mote-js/mote-js-parser.ts` and the `htmlparser2` dependency, and `mote-js-stack.ts` wires
  `moteJsTemplateParser` from the plugin.
- The boolean attribute dictionary is no longer mirrored: `mote-js-template-order.ts` builds its
  pattern from the plugin's `BOOLEAN_SORT_ATTRIBUTE_PATTERN` export. `@mote-js/eslint-plugin`
  becomes a runtime dependency and stays external to the bundle.
- `peerDependencies` declare `minimatch >=11.0.0 <12`, the range `@mote-js/eslint-plugin` asks
  for: its template layer matches file paths with `minimatch`, and the mote-js preset pulls that
  plugin into the runtime graph. `eslint >=10.14.0` brings `^11.0.5`, so nothing new must resolve.

## [0.4.3] - 2026-12-22

### Fixed

- `peerDependencies` declare ranges again: `@typescript-eslint/utils >=8.0.0 <9`,
  `eslint-plugin-svelte >=3.0.0 <4`, `typescript >=5.4.0 <7`, `typescript-eslint >=8.0.0 <9`.
  0.4.2 carried exact pins in place of those ranges, which narrowed the published contract to the
  versions this repository happens to build against — a consumer on TypeScript 5.9 reads as an
  unmet peer although the rule engine supports it.

## [0.4.2] - 2026-12-22

### Added

- README carries npm and CI badges, and CI publishes a Jekyll site to GitHub Pages on every push
  to `main`: `pnpm pages` assembles `dist/` (index.md from the README, CHANGELOG.md, `_config.yml`)
  and the deploy job uploads it to the `github-pages` environment.

### Changed

- Template attribute grouping tests boolean names against their camelCase form: `is-primary` and
  `has-submit-button` join the `is*` / `has*` boolean group, because the framework addresses both
  spellings as one prop (`camelName`, 2.5).

## [0.4.1] - 2026-12-22

### Changed

- `pnpm renew` raises dependencies and tool pins through `conventions renew --actions` from
  `@mote-js/conventions`; peer ranges survive the run and the pnpm major moves upward only.

### Fixed

- `createMoteJsEslintStack()` now turns off `@typescript-eslint/consistent-type-imports` explicitly
  on template files. The rule requires type information but is not covered by
  `ts.configs.disableTypeChecked` (typescript-eslint categorises it as stylistic, not type-checked),
  so it crashed with `getParserServices` on `.html` files that use the mote-js parser.

## [0.4.0] - 2026-12-21

### Breaking changes

- The `mote-js` brand is now indivisible across the public API: every identifier, path and
  option string that used to carry the bare `mote` fragment has been renamed to `mote-js`
  (kebab, for paths and option values) or `moteJs` / `MoteJs` / `MOTE_JS` (camel / Pascal /
  screaming, for identifiers).
  - Subpath `eslint-plugin-code-sort/mote` → `eslint-plugin-code-sort/mote-js`.
  - `createMoteEslintStack()` → `createMoteJsEslintStack()`; the `MoteStackOptions` type → `MoteJsStackOptions`.
  - `scriptRanks: 'mote-component'` → `scriptRanks: 'mote-js-component'`; the internal `MOTE_COMPONENT_DEF`
    constant → `MOTE_JS_COMPONENT_DEF`.
  - Parser `moteTemplateParser` → `moteJsTemplateParser`; the parser `meta.name` →
    `eslint-plugin-code-sort/mote-js-template-parser`.
  - AST node types `MoteAttribute` / `MoteChild` / `MoteElement` / `MoteLoc` / `MotePosition` /
    `MoteProgram` / `MoteText` → their `MoteJs*` counterparts, and the `type` discriminator
    strings alongside them.
  - Rule `template-attributes-order` messageId `moteExpectedOrder` → `moteJsExpectedOrder`.
  - Source folder `src/mote/` → `src/mote-js/` with files renamed accordingly
    (`mote-parser.ts` → `mote-js-parser.ts`, and so on); build artefacts follow.
- Update hosts by pointing the subpath import at `mote-js`, renaming the factory call and
  the `scriptRanks` option, and swapping any custom rule configuration that referenced the
  old messageId.

## [0.3.4] - 2026-12-21

### Changed

- The plugin `meta` and the mote template parser `meta` now take their name/version from a single
  `src/version.ts` instead of hard-coded literals (which had drifted to `0.2.0`/`0.3.3`).
  `tests/version.test.ts` fails if those constants diverge from `package.json`, so a release bump
  needs only the manifest.

### Fixed

- `createMoteEslintStack()` now switches the type-aware rules off on template files (spreading
  `ts.configs.disableTypeChecked`, mirroring the svelte layer) and ignores markdown code fences
  (`ignores: ['**/*.md/**']`). The recommended stack enables `ts.configs.strictTypeChecked` globally,
  so a `.html` template — and the `0_0.html` a Markdown processor extracts from a ```html fence in a
  doc — was linted with `@typescript-eslint/*` rules against the mote parser's program-less AST,
  crashing with `You have used a rule which requires type information, but don't have parserOptions
  set to generate type information for this file`.

## [0.3.3] - 2026-12-21

### Fixed

- The mote template parser now exposes a `meta` object (`name` + `version`). ESLint 10 serializes
  the resolved configuration for `--fix`; a custom parser without `meta` was inlined verbatim, so
  spreading `createMoteEslintStack()` over `.html` templates aborted with
  `The configuration key "parser.parseForESLint" contains a function value, which cannot be serialized`.

## [0.3.2] - 2026-12-21

### Fixed

- `createMoteEslintStack()` and `createSvelteEslintStack()` no longer re-register the
  `code-sort` plugin. They stack on `createRecommendedEslintStack()` from `@mote-js/conventions`,
  which already binds the namespace; because rolldown inlines a separate `plugin.js` copy per
  entry, the preset's own registration was a different object and ESLint rejected a host that
  spread both with `Cannot redefine plugin "code-sort"`. The presets still reference the
  `code-sort/*` rules, which resolve against the plugin the recommended stack registers.

## [0.3.1] - 2026-12-21

### Fixed

- The manifest no longer ships a `postinstall` build hook: `files` excludes
  `bin/build.js`, so the hook crashed every consumer install with
  `MODULE_NOT_FOUND`. `prepublishOnly` still builds before publish.

## [0.3.0] - 2026-12-21

### Added

- Rule `template-attributes-order` extended to mote-js `.html` templates through
  the bundled mote parser: `class` → valued → boolean → `data-*` → `m-*` →
  events, alphabetical within a group, autofixable.
- Rule `script-order` gains the `scriptRanks: 'mote-component'` ladder: the
  reactive rung (signal → computed → effect) of mote-js component scripts; the
  rest of the ladder stays the neutral canon's job.
- Subpath `eslint-plugin-code-sort/mote` with `createMoteEslintStack()`: template
  parser block, mote attribute order and the reactive rung for a mote-js host.

## [0.2.0] - 2026-12-21

### Added

- Rule `module-order`: plain TS/JS module declaration order by the neutral canon
  (imports → types → constants → lets → executable code → functions → export tail),
  fixable; the engine face with the `UPPER_CAMEL_EXPORT_DEF` canon injected.
- Rule `declaration-spacing`: blank lines after imports, around multiline
  declarations and between ladder rungs, fixable (re-hosted from
  `@mote-js/sort-core`, which keeps exporting it as legacy).
- Hygiene rules re-hosted under the `code-sort/*` namespace: `button-explicit-type`
  (every `<button>` declares an explicit `type`; spread attributes no longer exempt
  the node), `dom-ref-null` (`bind:this` refs must be `$state(null)`/`$state.raw(null)`
  typed `T | null`, never `T | undefined`), `no-irregular-whitespace-text` (flags
  irregular whitespace in svelte template text except NBSP, U+00A0).
- `createSvelteEslintStack()` enables the three hygiene rules for `**/*.svelte`.
- Rule `template-attributes-order` extended to mote-js `.html` templates through
  the bundled mote parser: `class` → valued → boolean → `data-*` → `m-*` →
  events, alphabetical within a group, autofixable.
- Rule `script-order` gains the `scriptRanks: 'mote-component'` ladder: the
  reactive rung (signal → computed → effect) of mote-js component scripts; the
  rest of the ladder stays the neutral canon's job.
- Subpath `eslint-plugin-code-sort/mote` with `createMoteEslintStack()`: template
  parser block, mote attribute order and the reactive rung for a mote-js host.

## [0.1.0] - 2026-12-19

### Added

- Rule `script-order`: declaration order inside a Svelte 5 `<script>` block by
  the runes ladder, armed through the `scriptRanks: 'svelte-runes'` option.
- Rule `script-setup-order`: part order, alphabetical runs and
  "dependent declaration below" inside a Vue `<script setup>` block.
- Rule `template-attributes-order`: Vue template attribute groups with
  `class`/`id` pinned first and `:key` kept right after `v-for`; autofixable.
- Subpath `eslint-plugin-code-sort/svelte` with `createSvelteEslintStack()`:
  parser, language blocks, `eslint-plugin-svelte` recommended rules and the
  sorting rules for a Svelte host.
- Framework recognizer tables and scope collectors in `src/vue/`, injected into
  the neutral `@mote-js/sort-core` engine factory through `ScriptOrderModeDef`.
- Build pipeline: `tsc` declarations plus a rolldown ESM bundle in `build/`;
  Vitest suites resolving the engine straight from `mote-js` sources.
