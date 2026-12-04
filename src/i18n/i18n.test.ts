import { describe, expect, it } from 'vitest';
import { en } from './en';
import { es } from './es';

function shape(o: unknown, p = ''): string[] {
  if (Array.isArray(o)) return [`${p}[${o.length}]`];
  if (o && typeof o === 'object') return Object.keys(o).sort().flatMap((k) => shape((o as Record<string, unknown>)[k], `${p}.${k}`));
  return [`${p}:${typeof o}`];
}

describe('translations', () => {
  it('Spanish has exactly the same keys as English', () => {
    expect(shape(es).filter((k) => !k.startsWith('.seedNotes'))).toEqual(shape(en).filter((k) => !k.startsWith('.seedNotes')));
  });
});
