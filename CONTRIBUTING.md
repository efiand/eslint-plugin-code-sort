# Contributing

## Prerequisites

- Node `>=24 <25` (see `.nvmrc`)
- pnpm 11

## Clone and build

```bash
pnpm install
pnpm build
```

Published entry is **`build/`** only. After changing `src/`, run `pnpm build` before `pnpm lint` or linking into `site-platform`.

Local **link** (`link:../eslint-plugin-code-sort` on platform) is for development: platform does **not** run the plugin build — maintainers rebuild in this repo.

## Scripts

| Script          | Purpose                                       |
| --------------- | --------------------------------------------- |
| `pnpm lint`     | ESLint → Stylelint → Markdown → Biome → `tsc` |
| `pnpm lint:fix` | `pnpm lint` with `--fix` / `--write`          |
| `pnpm test`     | Vitest                                        |
| `pnpm docs:dev` | Docs site                                     |
| `pnpm renew`    | Align toolchain with sibling `site-platform`  |

## Lint snapshot (`lint/eslint-plugin-dev.js`)

Custom dev rules are a **manual copy** from `site-platform/src/platform/lint/eslint-plugin-site-platform.js` (subset only). Do **not** import `site-platform` from `eslint.config.js`.

When syncing:

1. Copy changed rule bodies into `lint/eslint-plugin-dev.js`.
2. Note the platform git tag in the commit message.
3. Keep Estree JSDoc typedefs aligned with the platform source (`checkJs` via `lint/**/*.js` in `tsconfig.json`). Regenerate layout via `tmp/rebuild-eslint-plugin-dev.js` when rules change. ESLint override for `lint/**`: только `no-restricted-syntax` off (default export).

## CodeGraph / Serena

Глобально (как в `site-platform` README):

```bash
npm i -g @colbymchenry/codegraph
uv tool install -p 3.13 serena-agent
```

- `codegraph.json` — whitelist `src/`, `tests/`, `bin/`, `docs-app/` (индекс в `.codegraph/`, gitignore).
- `.cursor/mcp.json` и `opencode.json` — `codegraph serve --mcp` и Serena через `bin/serena-mcp.js` (не прямой `serena` CLI на Windows).
- `.serena/project.yml` — `project_name` из `package.json`; локальные каталоги `.serena/cache`, `.serena/memories`, `project.local.yml` в gitignore.
- Первый индекс: `codegraph init`; дальше авто-sync в MCP-сессии. Ручной `codegraph sync` — только после смены `codegraph.json` или по запросу.
- MCP-файлы не входят в npm `files` — только для разработки в репо.

## Agent rules

See **`AGENTS.md`** (committed directly, not generated).
