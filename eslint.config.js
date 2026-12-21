import ts from 'typescript-eslint';

import plugin from './build/index.js';

/** @type {import('eslint').Linter.Config[]} */
export default [
	{
		ignores: [
			'build/**',
			'node_modules/**',
			'tmp/**',
			'bin/**',
			'eslint.config.js',
			'nano-staged.js',
			'vitest.config.js',
		],
	},

	...ts.configs.strictTypeChecked,

	{
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
		plugins: {
			'code-sort': plugin,
		},
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/no-misused-promises': 'error',

			// TypeScript strict type-checked rules for code quality
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
			'@typescript-eslint/prefer-nullish-coalescing': 'error',
			'@typescript-eslint/prefer-optional-chain': 'error',
			'@typescript-eslint/require-await': 'error',
			'code-sort/declaration-spacing': 'error',
			'code-sort/module-order': 'error',

			// General code quality
			curly: ['error', 'all'],
			eqeqeq: ['error', 'always'],
			'no-var': 'error',
			'prefer-const': 'error',
		},
	},

	{
		files: ['tests/**/*.test.ts'],
		rules: {
			'@typescript-eslint/no-unsafe-argument': 'off',
			// Tests can be more relaxed
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/unbound-method': 'off',
		},
	},
];
