#!/usr/bin/env node

// Сборка статического сайта GitHub Pages в `dist/`: index.md из README, копия
// CHANGELOG.md и `_config.yml` с параметрами Jekyll. Отдельный шаг от `pnpm build`:
// `dist/` нужен только CI перед публикацией Pages, в npm-артефакт не входит.

import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const PAGES_CONFIG = `title: eslint-plugin-code-sort
description: ESLint sorting rules for plain TS/JS modules and framework code blocks
theme: jekyll-theme-cayman
`;

/** Собирает `dist/` для Jekyll: index.md (front matter плюс README) и копию CHANGELOG.md. */
async function buildPages() {
	const distDir = path.join(packageRoot, 'dist');
	const readme = await readFile(path.join(packageRoot, 'README.md'), 'utf8');

	await mkdir(distDir, { recursive: true });
	await copyFile(path.join(packageRoot, 'CHANGELOG.md'), path.join(distDir, 'CHANGELOG.md'));
	await writeFile(path.join(distDir, '_config.yml'), PAGES_CONFIG);
	await writeFile(path.join(distDir, 'index.md'), `---\n${PAGES_CONFIG}---\n\n${readme}`);
}

try {
	await buildPages();
} catch (cause) {
	console.error(cause instanceof Error ? cause.message : String(cause));
	process.exit(1);
}
