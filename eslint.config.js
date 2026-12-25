// Правила, плагины и слой игнора приходят из `@mote-js/conventions`: стек читает `.gitignore`, поэтому
// здесь нет ни `dist/` с `tmp/`, ни исключений для `bin/` и корневых конфигов — они линтуются, а стек сам
// снимает тип-осознанные проверки там, где `tsc`-проекта нет. Правила порядка (`code-sort/*`) включает сам
// стек. В файле остаётся своё: репозиторий линтит себя собственным собранным плагином, а не его версией
// из реестра.
import { createRecommendedEslintStack } from '@mote-js/conventions/eslint';

import plugin from './dist/index.js';

// Стек регистрирует плагин из реестра — его тянет `@mote-js/conventions`. Самопроверка обязана видеть
// рабочее дерево, но отдельным блоком его не добавить: ESLint 10 запрещает одному ключу плагина два разных
// объекта (`Cannot redefine plugin` в `flat-config-schema.js`), и из-за этого падает вся конфигурация.
// Поэтому реестровая копия подменяется собранным `dist/index.js` внутри самого стека: регистрация остаётся
// единственной, только её экземпляром. Тот же своп закреплён за стеком и живёт у него в опции `plugins`;
// `.map` здесь ровно на то время, пока в devDependency установлен `@mote-js/conventions` без этой опции,
// и сворачивается в `createRecommendedEslintStack({ plugins: { 'code-sort': plugin } })`.
const stack = createRecommendedEslintStack().map((config) =>
	config.plugins?.['code-sort'] ? { ...config, plugins: { ...config.plugins, 'code-sort': plugin } } : config,
);

/** @type {import('eslint').Linter.Config[]} */
export default stack;
