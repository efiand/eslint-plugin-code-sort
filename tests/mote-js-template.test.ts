import { RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';

import { moteJsTemplateParser } from '../src/mote-js/mote-js-parser.js';
import { getAttributeGroup } from '../src/mote-js/mote-js-template-order.js';
import { templateAttributesOrderRule } from '../src/rules/template-attributes-order.js';

const ruleTester = new RuleTester({
	languageOptions: {
		parser: moteJsTemplateParser,
	},
});

describe('template-attributes-order — mote-js templates', () => {
	it('accepts the mote-js group ladder', () => {
		ruleTester.run('template-attributes-order', templateAttributesOrderRule, {
			invalid: [],
			valid: [
				{ code: '<div></div>', filename: 'index.html' },
				{ code: '<div class="card"></div>', filename: 'index.html' },
				{
					code: '<div class="card" onclick="go"></div>',
					filename: 'index.html',
				},
				{
					code: '<input type="text" disabled data-role="name" m-key="k" onclick="go">',
					filename: 'index.html',
				},
				{
					code: '<div class="card">\n\t<span type="hidden" data-id="1"></span>\n</div>',
					filename: 'index.html',
				},
				{
					code: '<recipe-card title="Борщ" is-primary="true"></recipe-card>',
					filename: 'index.html',
				},
				{
					code: '<input type="text" checked disabled has-submit-button>',
					filename: 'index.html',
				},
			],
		});
	});

	it('reports and fixes group inversions', () => {
		ruleTester.run('template-attributes-order', templateAttributesOrderRule, {
			invalid: [
				{
					code: '<div onclick="go" class="card"></div>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<div class="card" onclick="go"></div>',
				},
				{
					code: '<input disabled data-role="name" type="text">',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<input type="text" disabled data-role="name">',
				},
				{
					code: '<div m-key="k" data-role="name"></div>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<div data-role="name" m-key="k"></div>',
				},
				{
					code: '<a src="b.png" href="a.html"></a>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<a href="a.html" src="b.png"></a>',
				},
				{
					code: '<input disabled="{on}" checked>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<input checked disabled="{on}">',
				},
				{
					code: '<div class="card"><span data-id="1" type="hidden"></span></div>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<div class="card"><span type="hidden" data-id="1"></span></div>',
				},
				{
					code: '<recipe-card is-primary="true" title="Паста"></recipe-card>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<recipe-card title="Паста" is-primary="true"></recipe-card>',
				},
				{
					code: '<a has-submit="true" type="text" is-primary="true"></a>',
					errors: [{ messageId: 'moteJsExpectedOrder' }],
					filename: 'index.html',
					output: '<a type="text" has-submit="true" is-primary="true"></a>',
				},
			],
			valid: [],
		});
	});

	it('classifies kebab and camel boolean spellings alike', () => {
		expect(getAttributeGroup('is-primary')).toBe(getAttributeGroup('isPrimary'));
		expect(getAttributeGroup('is-primary')).toBe(getAttributeGroup('checked'));
		expect(getAttributeGroup('has-submit-button')).toBe(getAttributeGroup('hasSubmitButton'));
		expect(getAttributeGroup('has-submit-button')).toBe(getAttributeGroup('checked'));
	});
});
