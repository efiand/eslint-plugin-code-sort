import { readFileSync } from 'node:fs';
import { moteJsTemplateParser } from '@mote-js/eslint-plugin';
import { describe, expect, it } from 'vitest';

import { plugin } from '../plugin.js';
import { CODE_SORT_PLUGIN_NAME, CODE_SORT_PLUGIN_VERSION } from '../version.js';

const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
	name: string;
	version: string;
};

const pluginManifest = JSON.parse(
	readFileSync(new URL('../../node_modules/@mote-js/eslint-plugin/package.json', import.meta.url), 'utf8'),
) as { version: string };

describe('package identity', () => {
	it('states the name and version the manifest carries', () => {
		expect(CODE_SORT_PLUGIN_NAME).toBe(manifest.name);
		expect(CODE_SORT_PLUGIN_VERSION).toBe(manifest.version);
		expect(plugin.meta).toEqual({ name: CODE_SORT_PLUGIN_NAME, version: CODE_SORT_PLUGIN_VERSION });
	});

	it('carries the mote-js template parser meta from the framework plugin', () => {
		// The parser lives in @mote-js/eslint-plugin; its meta version tracks that package, not this one.
		expect(moteJsTemplateParser.meta.version).toBe(pluginManifest.version);
	});
});
