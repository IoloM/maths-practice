/** A set or mock gives an unusual answer the same second reading a single question does. */
import { describe, expect, it, vi } from 'vitest';
import { ans } from '../src/engine/templates/helpers';
import { parseExpr } from '../src/engine/marking/parse';
import type { Instance } from '../src/engine/templates/types';

vi.mock('../src/engine/marking/ce-fallback', () => ({
  ceNormalise: async (s: string) => (s === '\\weird{3x^2-2x-2}' ? '3x^{2} - 2x - 2' : null),
}));
const { rescueUnusual, markInstance } = await import('../src/lib/set-marking');

const inst = {
  templateId: 't',
  seed: 1,
  parts: [{ label: 'a', marks: 2, prompt: '', answer: ans.expr(parseExpr('3x^2 - 2x - 2'), ['x']), scheme: [], hints: [], solution: [], errors: [] }],
} as unknown as Instance;

describe('rescueUnusual', () => {
  it('re-reads an answer the plain reader rejects, so it is marked as in practice', async () => {
    const out = await rescueUnusual([inst], { '0:a': '\\weird{3x^2-2x-2}' });
    expect(out['0:a']).toBe('3x^{2} - 2x - 2');
    expect(markInstance(inst, { a: out['0:a'] })[0].verdict).toBe('correct');
  });
  it('leaves readable answers, and ones the second reader can’t help with, as typed', async () => {
    expect(await rescueUnusual([inst], { '0:a': '3x^2 - 2x' })).toEqual({ '0:a': '3x^2 - 2x' });
    expect(await rescueUnusual([inst], { '0:a': '\\other{x}' })).toEqual({ '0:a': '\\other{x}' });
    expect(await rescueUnusual([inst], undefined)).toEqual({});
  });
});
