# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versions follow [SemVer](https://semver.org/).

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
