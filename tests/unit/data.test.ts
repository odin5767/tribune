import { describe, expect, it } from 'vitest';
import * as D from '../../src/data/football.ts';
import { legacy, plain } from './helpers.ts';

describe('Référentiel : identique à src/legacy/core.js', () => {
  const names = ['DIV', 'LVL', 'FN', 'LN', 'NATP', 'ROLES', 'RO_OFF', 'RO_MIX', 'NEAR', 'FS', 'FORM', 'STYL', 'STC', 'AK', 'AW', 'AP', 'COACH_STY', 'STY'] as const;
  for (const n of names) it(n, () => expect(plain((D as any)[n])).toEqual(plain(legacy[n])));
});
