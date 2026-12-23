# Contributing

## Prerequisites

- Node `>=24 <25` (see `.nvmrc`)
- pnpm 12 — the major CI pins in `.github/workflows`; `pnpm renew` keeps the pin in
  step with the local major
- `pnpm install` pulls the `@mote-js/conventions` toolchain — the CLI behind `pnpm lint`
  and its peer set, so `node_modules` is heavier than the shipped package alone
- `pnpm-workspace.yaml` disables pnpm's release-age window (`minimumReleaseAge: 0`): a package
  published minutes ago has to install today, and the exact pins plus the CI publish gate carry
  the supply-chain control here

## Clone and build

```bash
pnpm install
pnpm build
```

`@mote-js/sort-core` comes from the registry, so a clean checkout needs no sibling
repository. The published entry is **`build/`** only: after changing `src/`, run
`pnpm build` before `pnpm lint`, because `eslint.config.js` imports the plugin
from `./build/index.js`.

## Scripts

| Script           | Purpose                                                               |
| ---------------- | --------------------------------------------------------------------- |
| `pnpm build`     | `tsc` declarations, then a rolldown ESM bundle into `build/`          |
| `pnpm lint`      | `conventions lint`: ESLint, Markdown, Biome, typecheck                |
| `pnpm lint:fix`  | `conventions lint --fix`                                              |
| `pnpm pages`     | GitHub Pages site into `dist/` (Jekyll source for CI)                 |
| `pnpm renew`     | dependencies to latest, tool pins in configs, GitHub Actions versions |
| `pnpm test`      | Vitest over `tests/**/*.test.ts`                                      |
| `pnpm typecheck` | `tsc --noEmit -p tsconfig.json`                                       |

`pnpm renew` runs `conventions renew --actions` from `@mote-js/conventions`: dependencies to
their newest release — `.npmrc` keeps the pins exact — then the `$schema` pin in `biome.json`,
the pnpm major and the `uses:` versions in `.github/workflows`, then an install and a warning
pass over the peer ranges. `typescript` stays out of the bump: `peerDependencies.typescript`
is capped at `<7`. A peer that declares a range keeps it — the mirror writes over an exact pin
only — and the pnpm major moves upward only, so a CI ahead of the local one is reported, not
rewritten.

## Lint configuration

`pnpm lint` runs the `conventions` CLI from `@mote-js/conventions`: ESLint, Stylelint
(only when a `stylelint.config.js` exists — this repository has none), Markdownlint,
Biome last, then `pnpm typecheck`. The Markdown rules come from the `./markdownlint`
config that package ships; the repository's own `.markdownlint-cli2.jsonc` adds one
exemption on top — `dist/**`, the generated Pages source that duplicates README and
CHANGELOG with a Jekyll front matter; Markdown alone runs through
`pnpm exec conventions md-lint`.

- `eslint.config.js` — `typescript-eslint` `strictTypeChecked` plus this package's
  own rules (`code-sort/module-order`, `code-sort/declaration-spacing`). Ignores
  `build/`, `bin/`, `tmp/` and the root config files.
- `biome.json` — extends `@mote-js/conventions/biome`: format for JS, JSON and HTML,
  plus import and key sorting through `assist`; the linter rule groups are off.
- `nano-staged.js` with `.husky/pre-commit` — Biome and ESLint over staged files.
- `bin/**` sits outside `tsconfig.json` (`include` covers `src/` and `tests/`), so
  its JSDoc carries the types and is not type-checked.

## CodeGraph / Serena

Оба MCP-сервера описаны в глобальном `~/.qoder/mcp.json`: `serena` на `~/.qoder/serena-mcp.js`
и `codegraph`. Qoder берёт MCP-конфиг из каталога настроек, а не из проекта, поэтому репозиторий
хранит только настройки самих инструментов и не дублирует их регистрацию.

Установка:

```bash
npm i -g @colbymchenry/codegraph
uv tool install -p 3.13 serena-agent
```

- `codegraph.json` — `include` покрывает `bin/`, `src/`, `tests/` (индекс в `.codegraph/`, gitignore).
- `.serena/project.yml` — `project_name` из `package.json`, `language_servers` — `svelte`; локальные каталоги `.serena/cache`, `.serena/memories`, `project.local.yml` в gitignore.
- Первый индекс: `codegraph init`; дальше авто-sync в MCP-сессии. Ручной `codegraph sync` — только после смены `codegraph.json` или по запросу.
- Настройки инструментов не входят в npm `files` — только для разработки в репо.

## Agent rules

See **`AGENTS.md`** (committed directly, not generated).
