# Contributing

## Prerequisites

- Node `>=24 <25` — the major in [`.nvmrc`](.nvmrc), which `conventions setup-nvmrc` writes from
  `@mote-js/conventions` (`prepare`), so the pin moves with the toolchain rather than by hand.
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
repository. The published entry is **`dist/`** only: after changing `src/`, run
`pnpm build` before `pnpm lint`, because `eslint.config.js` imports the plugin
from `./dist/index.js`.

## Scripts

| Script           | Purpose                                                               |
| ---------------- | --------------------------------------------------------------------- |
| `pnpm agents`    | `conventions setup-agents`: merges `agents/RULES.md` into `AGENTS.md` |
| `pnpm build`     | `tsc` declarations, then a rolldown ESM bundle into `dist/`           |
| `pnpm lint`      | `conventions lint`: ESLint, Markdown, Biome, typecheck                |
| `pnpm lint:fix`  | `conventions lint --fix`                                              |
| `pnpm pages`     | `conventions build-pages`: GitHub Pages source into `site/`           |
| `pnpm renew`     | dependencies to latest, tool pins in configs, GitHub Actions versions |
| `pnpm test`      | Vitest over `src/**/tests/**/*.test.ts`                               |
| `pnpm typecheck` | `tsc --noEmit -p tsconfig.json`                                       |

`pnpm renew` runs `conventions renew --actions` from `@mote-js/conventions`: dependencies to
their newest release — `.npmrc` keeps the pins exact — then the `$schema` pin in `biome.json`,
the pnpm major and the `uses:` versions in `.github/workflows`, then an install and a warning
pass over the peer ranges. `typescript` stays out of the bump: `peerDependencies.typescript`
is capped at `<7`. A peer that declares a range keeps it — the mirror writes over an exact pin
only — and the pnpm major moves upward only, so a CI ahead of the local one is reported, not
rewritten.

Neither build step carries a local pipeline: `bin/build.js` names the entries, the externals and
`cleanOutDir`, and the passes run through the `./rolldown` export of `@mote-js/conventions`; `pnpm pages`
takes the Jekyll front matter from the `site` block of `package.json`. `rolldown` and `typescript` are optional
peers of that package, which is why this repository keeps both in `devDependencies`.

## Lint configuration

`pnpm lint` runs the `conventions` CLI from `@mote-js/conventions`: ESLint, Stylelint
(only when a `stylelint.config.js` exists — this repository has none), Markdownlint,
Biome last, then `pnpm typecheck`. The Markdown rules and the paths they skip come
from the `./markdownlint` config that package ships: it turns on `markdownlint-cli2`'s
own `gitignore` option, so `site/` — the generated Pages source that duplicates README
and CHANGELOG under a Jekyll front matter — is excluded by `.gitignore` like every
other build output, and the repository owns no `.markdownlint-cli2.jsonc`. Markdown
alone runs through `pnpm exec conventions md-lint`.

- `eslint.config.js` — the `createRecommendedEslintStack()` of `@mote-js/conventions`: core,
  `typescript-eslint`, `jsdoc`, `perfectionist`, `unicorn` and `unused-imports` come with it, the stack puts
  `code-sort/module-order` and `code-sort/declaration-spacing` on at `error` itself, and its ignore layer
  reads `.gitignore`, so `dist/`, `site/`, `node_modules/` and `tmp/` are not restated here.
  `bin/`, `nano-staged.js` and the root configs are linted like any other source — the stack only drops the
  type-aware rules for the plain-JS ones. One local thing survives in the file: the plugin registration
  pointing at `./dist/index.js` instead of the registry copy the stack registers.
- `biome.json` — extends `@mote-js/conventions/biome`: format for JS, JSON and HTML,
  plus import and key sorting through `assist`; the linter rule groups are off.
- `tsconfig.json` — extends `@mote-js/conventions/tsconfig.base.json` and layers the one option that is
  local, `types: ["node"]`; `tsconfig.build.json` derives declarations and `outDir` from it.
- `vitest.config.js` — `createRecommendedVitestConfig({ from: import.meta.url })` from
  `@mote-js/conventions/vitest`: root, `node` environment and the `**/tests/**/*.test.ts` glob come from the
  preset, and the repository needs no alias because `@mote-js/sort-core` resolves from the registry.
- `.vscode/settings.json` and `.vscode/extensions.json` — written by `conventions setup-vscode`, which
  `pnpm install` runs through `prepare`. Biome as the formatter, fixers on save, Prettier off, the ESLint and
  Markdownlint recommendations: all of it arrives from `@mote-js/conventions` (`./vscode/settings`,
  `./vscode/extensions`), and the repository hand-writes only what those layers do not name.
- `.nvmrc` — the Node major `@mote-js/conventions` tests the stack on: `conventions setup-nvmrc` writes it and
  warns when `engines.node` names another major. The file stays committed — CI reads it in the step that
  installs Node, before the `prepare` hook could generate it.
- `nano-staged.js` with `.husky/pre-commit` — spreads `NANO_STAGED_PRESET` from
  `@mote-js/conventions/nanostaged`: ESLint `--fix`, then Biome `check --write` as the formatter last.
- `bin/**` sits outside `tsconfig.json` (`include` covers `src/**`, suites included), so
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

- `.serena/project.yml` — `project_name` из `package.json`, `language_servers` — `svelte`; сам Serena
  пишет `.serena/.gitignore`, где лежат `/cache`, `/memories` и `/project.local.yml`.
- Первый индекс: `codegraph init`; дальше авто-sync в MCP-сессии. Ручной `codegraph sync` — только по запросу.
- Отдельного конфига для CodeGraph в репозитории нет: индекс берёт отслеживаемые Git каталоги по умолчанию и
  отсекает игнорируемое, а `codegraph.json` нужен только для обратных случаев (`exclude` закоммиченного
  вендора, `include` специально игнорируемого исходника, `extensions` нестандартного расширения).
- Каталог инструмента игнорирует себя сам: `.codegraph/.gitignore` пишет `*` плюс `!.gitignore`,
  `.serena/.gitignore` — свои локальные пути, `.husky/_/.gitignore` — `*`. Поэтому ни одной из этих папок
  нет в корневом списке: наружу выходит только сам файл игнора, а не машинозависимый кэш.
- Настройки инструментов не входят в npm `files` — только для разработки в репо.

## Agent rules

`AGENTS.md` is a generated artifact: it sits in `.gitignore` and `pnpm agents`
(`conventions setup-agents`) rebuilds it by merging the shared rules of `@mote-js/conventions` with the
local `agents/RULES.md`. Edit `agents/RULES.md` — or the shared source in the mote-js monorepo — never
`AGENTS.md`.
