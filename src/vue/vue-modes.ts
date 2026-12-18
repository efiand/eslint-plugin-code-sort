import type { ScriptOrderModeDef } from '@mote-js/sort-core';
import type { TSESTree } from '@typescript-eslint/utils';

// Vue ordering canon: macros, composables, hooks, watch, defineExpose.
// All framework knowledge lives here only — the @mote-js/sort-core engine stays neutral.

const COMPOSABLE_LABEL = 'composables (route → stores → others → local)';

const COMPOSABLE_ROUTE = new Set(['useRoute', 'useRouter']);

// javascript.md § "Order inside .ts modules" plus the ref/reactive singleton from vue.md § Composable.
const LABELS_TS_MODULE = {
	2: 'types',
	3: 'constants',
	4: 'let',
	5: 'ref / reactive (module state)',
	6: 'private functions',
	7: 'public exports',
	8: 'export { … } / export * from',
};

const MACRO_LABEL = 'macros (defineOptions → defineModel → defineProps → defineEmits)';

const MACRO_SUBS: Record<string, number> = {
	defineEmits: 3,
	defineModel: 1,
	defineOptions: 0,
	definePageMeta: -1,
	defineProps: 2,
	defineSlots: 2,
	withDefaults: 2,
};

const NO_SKIP = new Set<number>();

// Macros, composables, hooks, watch and defineExpose are not ranked at the .ts-module level —
// those kinds carry no entry in the table, so they stay unranked.
const RANKS_BY_KIND_TS_MODULE = {
	const: 3,
	exportClause: 8,
	exportedMethod: 7,
	let: 4,
	method: 6,
	reactive: 5,
	type: 2,
};

const RANKS_BY_KIND_VUE = {
	composable: 6,
	const: 3,
	exportClause: 8,
	exportedMethod: 8,
	expose: 11,
	hook: 9,
	let: 4,
	macro: 5,
	method: 8,
	reactive: 7,
	type: 2,
	watch: 10,
};

const REACTIVE_LABEL = 'ref → reactive → computed';

// vue.md § "Order inside <script setup>" (11 parts) and tsScope (a use*/defineStore body) — one canon.
const LABELS_VUE = {
	2: 'types',
	3: 'constants',
	4: 'let',
	5: MACRO_LABEL,
	6: COMPOSABLE_LABEL,
	7: REACTIVE_LABEL,
	8: 'methods',
	9: 'lifecycle hooks',
	10: 'watch',
	11: 'defineExpose',
};

const REACTIVE_SUBS: Record<string, number> = {
	computed: 2,
	reactive: 1,
	ref: 0,
	shallowReactive: 1,
	shallowRef: 0,
	toRef: 0,
	toRefs: 0,
};

// Within a part, alphabetical; hooks follow the Vue execution order, watch/defineExpose carry no order.
const SKIP_HOOKS_WATCH = new Set([9, 10, 11]);

const WATCH_CALLEES = new Set(['watch', 'watchEffect', 'watchPostEffect', 'watchSyncEffect']);

const COMPOSABLE_PATTERN = /^use[A-Z]/u;

const HOOK_PATTERN = /^on[A-Z]/u;

const EXPOSE_NAMES = new Set(['defineExpose']);

const STORE_CALLEES = new Set(['defineStore']);

function isNodeType<Type extends string>(
	node: TSESTree.Node,
	type: Type,
): node is Extract<TSESTree.Node, { type: Type }> {
	return (node.type as string) === type;
}

function getCalleeName(node: TSESTree.CallExpression): string {
	return isNodeType(node.callee, 'Identifier') ? node.callee.name : '';
}

function getArrowBody(node: null | TSESTree.Node | undefined): null | TSESTree.Statement[] {
	if (node === null || node === undefined) {
		return null;
	}
	if (!isNodeType(node, 'ArrowFunctionExpression')) {
		return null;
	}
	if (!isNodeType(node.body, 'BlockStatement')) {
		return null;
	}
	return node.body.body;
}

function isDefineStoreScopeDeclarator(declarator: TSESTree.VariableDeclarator): boolean {
	const { init } = declarator;
	if (init === null || !isNodeType(init, 'CallExpression')) {
		return false;
	}
	return getCalleeName(init) === 'defineStore';
}

function pushDefineStoreScopeBody(declarator: TSESTree.VariableDeclarator, bodies: TSESTree.Node[][]): void {
	const { init } = declarator;
	if (init === null || !isNodeType(init, 'CallExpression')) {
		return;
	}
	const [, setupBody] = init.arguments;
	if (setupBody === undefined) {
		return;
	}
	const body = getArrowBody(setupBody);
	if (body) {
		bodies.push(body);
	}
}

function appendUseComposableScopeBody(declarator: TSESTree.VariableDeclarator, bodies: TSESTree.Node[][]): void {
	if (!isNodeType(declarator.id, 'Identifier') || !/^use[A-Z]/u.test(declarator.id.name)) {
		return;
	}
	const { init } = declarator;
	if (init === null) {
		return;
	}
	const body = getArrowBody(init);
	if (body) {
		bodies.push(body);
	}
}

function appendScopeBodyFromStatement(stmt: TSESTree.Node, bodies: TSESTree.Node[][]): void {
	const declaration = isNodeType(stmt, 'ExportNamedDeclaration') ? stmt.declaration : stmt;
	if (declaration === null || !isNodeType(declaration, 'VariableDeclaration')) {
		return;
	}
	const [declarator] = declaration.declarations;
	if (!declarator || !isNodeType(declarator.id, 'Identifier')) {
		return;
	}
	if (isDefineStoreScopeDeclarator(declarator)) {
		pushDefineStoreScopeBody(declarator, bodies);
		return;
	}
	appendUseComposableScopeBody(declarator, bodies);
}

function getScopeBodies(statements: readonly TSESTree.Node[]): TSESTree.Node[][] {
	const bodies: TSESTree.Node[][] = [];
	for (const stmt of statements) {
		appendScopeBodyFromStatement(stmt, bodies);
	}
	return bodies;
}

function getComposableSub(name: string, importSource: string | undefined): null | number {
	if (COMPOSABLE_ROUTE.has(name)) {
		return 0;
	}
	if (importSource && (/\/stores?\//.test(importSource) || /\/store$/.test(importSource) || /Store$/.test(name))) {
		return 1;
	}
	if (name === 'useI18n') {
		return 3;
	}
	// Without an explicit import (Nuxt auto-import) the subgroup is unproven — skip subOrder.
	if (!importSource) {
		return null;
	}
	if (
		/\/composables?\//.test(importSource) ||
		importSource.startsWith('./') ||
		importSource.startsWith('../') ||
		importSource.startsWith('~/') ||
		importSource.startsWith('@/')
	) {
		return 4;
	}
	return 2;
}

// use*()/defineStore bodies and <script setup>: the vue.md canon (11 parts).
const TS_SCOPE_DEF: ScriptOrderModeDef = {
	alphabetSkipRanks: SKIP_HOOKS_WATCH,
	composablePattern: COMPOSABLE_PATTERN,
	composableSub: getComposableSub,
	exposeNames: EXPOSE_NAMES,
	helperTrack: { reactiveRank: 7 },
	hookPattern: HOOK_PATTERN,
	id: 'tsScope',
	labelsByRank: LABELS_VUE,
	macroSubs: MACRO_SUBS,
	ranksByKind: RANKS_BY_KIND_VUE,
	reactiveSubs: REACTIVE_SUBS,
	storeCallees: STORE_CALLEES,
	watchCallees: WATCH_CALLEES,
};

// .ts module: the javascript.md canon, with use*()/defineStore bodies under the vue.md canon.
const TS_MODULE_DEF: ScriptOrderModeDef = {
	alphabetSkipRanks: NO_SKIP,
	// Cast through unknown: the two checkouts install different @typescript-eslint/types,
	// so structural compatibility of TSESTree nodes across installs is not provable.
	collectScopeBodies: getScopeBodies as unknown as ScriptOrderModeDef['collectScopeBodies'],
	composablePattern: COMPOSABLE_PATTERN,
	composableSub: getComposableSub,
	exposeNames: EXPOSE_NAMES,
	hookPattern: HOOK_PATTERN,
	id: 'tsModule',
	isExportedTypeRankedFirst: true,
	labelsByRank: LABELS_TS_MODULE,
	macroSubs: MACRO_SUBS,
	nestedScopeDef: TS_SCOPE_DEF,
	ranksByKind: RANKS_BY_KIND_TS_MODULE,
	reactiveSubs: REACTIVE_SUBS,
	storeCallees: STORE_CALLEES,
	watchCallees: WATCH_CALLEES,
};

const VUE_DEF: ScriptOrderModeDef = { ...TS_SCOPE_DEF, id: 'vue' };

export { TS_MODULE_DEF, TS_SCOPE_DEF, VUE_DEF };
