import { defineConfig } from 'vitest/config';

// Le calendrier du jeu date les journées à l'heure locale : les empreintes de référence (tests/unit/gold.ts) ont été prises
// à l'heure de Paris. Même fuseau partout (machine de développement, GitHub), sinon les dates — et les empreintes — changent.
process.env.TZ = 'Europe/Paris';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    env: { TZ: 'Europe/Paris' },
  },
});
