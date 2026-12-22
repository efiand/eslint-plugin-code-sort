import type { ScriptOrderModeDef } from '@mote-js/sort-core';

// mote-js component script canon: the engine ranks the reactive rung only. Every other kind
// carries no entry in the table, so the engine skips it and the vanilla module-order canon
// keeps its say — the two branches complement each other without double-reporting.

const NO_SKIP = new Set<number>();

const RANKS_BY_KIND_MOTE_JS_COMPONENT = {
	reactive: 7,
};

// Sub-order inside the reactive rung: signal → computed → effect, alphabetical within a sub.
const REACTIVE_SUBS: Record<string, number> = {
	computed: 1,
	effect: 2,
	signal: 0,
};

const MOTE_JS_COMPONENT_DEF: ScriptOrderModeDef = {
	alphabetSkipRanks: NO_SKIP,
	id: 'mote-js-component',
	isUpperCamelRanking: true,
	labelsByRank: { 7: 'reactive (signal → computed → effect)' },
	ranksByKind: RANKS_BY_KIND_MOTE_JS_COMPONENT,
	reactiveSubs: REACTIVE_SUBS,
};

export { MOTE_JS_COMPONENT_DEF };
