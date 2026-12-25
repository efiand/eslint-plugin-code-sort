#!/usr/bin/env node

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPackage } from '@mote-js/conventions/rolldown';

// Список внешний — константа вершины файла: `packageRoot` ниже считается вызовом, а канон порядка
// модулей ставит UPPER-константу перед такими фабриками.
const EXTERNAL = [
	'@mote-js/eslint-plugin',
	'@mote-js/sort-core',
	'@typescript-eslint/utils',
	'eslint',
	'eslint-plugin-svelte',
	'eslint-plugin-vue',
	'svelte-eslint-parser',
	'typescript',
	'typescript-eslint',
	'vue-eslint-parser',
];

const packageRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

try {
	await buildPackage({
		entry: path.join(packageRoot, 'src', 'index.ts'),
		external: EXTERNAL,
		outFile: path.join(packageRoot, 'dist', 'index.js'),
		packageRoot,
		tscProject: 'tsconfig.build.json',
	});

	await buildPackage({
		cleanOutDir: 'none',
		entry: path.join(packageRoot, 'src', 'svelte-stack.ts'),
		external: EXTERNAL,
		outFile: path.join(packageRoot, 'dist', 'svelte-stack.js'),
		packageRoot,
	});

	await buildPackage({
		cleanOutDir: 'none',
		entry: path.join(packageRoot, 'src', 'mote-js', 'mote-js-stack.ts'),
		external: EXTERNAL,
		outFile: path.join(packageRoot, 'dist', 'mote-js-stack.js'),
		packageRoot,
	});
} catch (cause) {
	console.error(cause instanceof Error ? cause.message : String(cause));
	process.exit(1);
}
