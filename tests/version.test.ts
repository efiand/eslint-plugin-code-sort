import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { moteTemplateParser } from '../src/mote/mote-parser.js';
import plugin from '../src/plugin.js';
import { CODE_SORT_PLUGIN_NAME, CODE_SORT_PLUGIN_VERSION } from '../src/version.js';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
	name: string;
	version: string;
};

describe('package identity', () => {
	it('states the name and version the manifest carries', () => {
		expect(CODE_SORT_PLUGIN_NAME).toBe(manifest.name);
		expect(CODE_SORT_PLUGIN_VERSION).toBe(manifest.version);
		expect(plugin.meta).toEqual({ name: CODE_SORT_PLUGIN_NAME, version: CODE_SORT_PLUGIN_VERSION });
	});

	it('shares the manifest version with the mote template parser meta', () => {
		// The parser needs `meta` for ESLint config serialization; its version must track the package.
		expect(moteTemplateParser.meta.version).toBe(CODE_SORT_PLUGIN_VERSION);
	});
});
