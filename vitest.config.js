// Корень, окружение и глоб тестов задаёт пресет `@mote-js/conventions/vitest`: тесты идут по исходникам,
// а не по `dist`, поэтому сборка не становится предварительным условием проверки. От конфига нужна только
// его собственная папка — по ней пресет считает `root`.
import { createRecommendedVitestConfig } from '@mote-js/conventions/vitest';

export default createRecommendedVitestConfig({ from: import.meta.url });
