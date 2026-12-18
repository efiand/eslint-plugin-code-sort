# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versions follow [SemVer](https://semver.org/).

## [0.1.0] - Unreleased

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
