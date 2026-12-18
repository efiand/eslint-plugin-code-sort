/** @type {import('nano-staged').Configuration} */
export default {
	'*.{js,mjs,ts}': ['biome check --write'],
	'*.json': ['biome check --write'],
};
