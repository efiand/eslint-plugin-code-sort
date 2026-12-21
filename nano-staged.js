/** @type {import('nano-staged').Configuration} */
export default {
	'*.{js,mjs,ts}': ['biome check --write', 'eslint --fix'],
	'*.json': ['biome check --write'],
};
