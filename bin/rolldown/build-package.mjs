#!/usr/bin/env node

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'rolldown';

/**
 * @param options
 * @param options.packageRoot Absolute package root.
 * @param options.entry Rolldown input.
 * @param options.outFile Absolute output .js path.
 * @param [options.external]
 * @param [options.banner]
 * @param [options.codeSplitting]
 * @param [options.tscProject] Relative to packageRoot; runs before Rolldown when set.
 * @param [options.cleanBuildDir] Whether to wipe `build/` before tsc (default `all`).
 */
async function buildPackage({
	banner,
	cleanBuildDir = 'all',
	codeSplitting = false,
	entry,
	external = [],
	outFile,
	packageRoot,
	tscProject,
}) {
	const outDir = path.dirname(outFile);
	if (cleanBuildDir === 'all') {
		fs.rmSync(outDir, { force: true, recursive: true });
	}
	fs.mkdirSync(outDir, { recursive: true });

	if (tscProject !== undefined) {
		execSync(`pnpm exec tsc -p ${tscProject}`, { cwd: packageRoot, stdio: 'inherit' });
	}

	await build({
		external,
		input: entry,
		output: {
			...(banner === undefined ? {} : { banner }),
			...(codeSplitting ? { dir: outDir } : { file: outFile }),
			codeSplitting,
			format: 'esm',
			minify: false,
			...(tscProject === undefined ? {} : { sourcemap: true }),
		},
		platform: 'node',
	});

	if (banner !== undefined && process.platform !== 'win32') {
		fs.chmodSync(outFile, 0o755);
	}
}

export { buildPackage };
