import type { Linter } from 'eslint';

/** Default boolean attr pattern (HTML plus is-prefix and has-prefix props). */
const DEFAULT_BOOLEAN_PATTERN =
	'(?:async|autofocus|autoplay|checked|controls|defer|disabled|hidden|loop|module|multiple|muted|nomodule|novalidate|open|readonly|required|reversed|selected|is[A-Z]\\w*|has[A-Z]\\w*)';

function classBooleanValuedBindEvents(
	booleanPattern = DEFAULT_BOOLEAN_PATTERN,
): Array<string | { match: string | string[]; sort: string }> {
	return [
		'class',
		{ match: '/^class:/u', sort: 'alphabetical' },
		{
			match: ['!/:/u', `!/^(?:${booleanPattern})$/u`, '!/^data-/u', '!/^on[a-z]/u', '!/^role$/u', '!/^aria-/u'],
			sort: 'alphabetical',
		},
		{ match: `/^(?:${booleanPattern})$/u`, sort: 'alphabetical' },
		'role',
		{ match: '/^aria-/u', sort: 'alphabetical' },
		{ match: '/^data-/u', sort: 'alphabetical' },
		{ match: ['/:/u', '!/^on:/u'], sort: 'alphabetical' },
		{ match: ['/^on[a-z]/u', '/^on:/u'], sort: 'alphabetical' },
	];
}

function createSvelteSortAttributesConfig(
	options: { booleanAttributePattern?: string; order?: string } = {},
): Linter.Config {
	const pattern = options.booleanAttributePattern ?? DEFAULT_BOOLEAN_PATTERN;
	const orderId = options.order ?? 'class-boolean-valued-bind-events';
	const order =
		orderId === 'class-boolean-valued-bind-events'
			? classBooleanValuedBindEvents(pattern)
			: classBooleanValuedBindEvents(pattern);
	return {
		files: ['**/*.svelte'],
		rules: {
			'svelte/sort-attributes': [
				'error',
				{
					order,
				},
			],
		},
	};
}

export { createSvelteSortAttributesConfig };
