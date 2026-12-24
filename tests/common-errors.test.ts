/**
 * Every wrong answer a question lists as a common error (with its own feedback) must be reachable: typed, it is
 * caught as that error, and is never marked right. Three of each question.
 */
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES } from '../src/content/templates/all.gen';
import { generateInstance } from '../src/engine/templates/validate';
import { canonicalResponse, markPart, numericText } from '../src/engine/marking/mark';
import type { AnswerSpec, NumericSpec } from '../src/engine/marking/types';

function cases() {
  const out: { id: string; part: ReturnType<typeof generateInstance>['parts'][number]; want: string; response: unknown }[] = [];
  for (const t of ALL_TEMPLATES)
    for (const seed of [1, 2, 3]) {
      const q = generateInstance(t, seed);
      for (const part of q.parts)
        for (const e of part.errors) {
          const a: AnswerSpec = part.answer;
          let response: unknown;
          if (a.type === 'hypothesis' && e.spec.type === 'numeric') response = { ...(canonicalResponse(a) as Record<string, string>), stat: numericText(e.spec as NumericSpec) };
          else response = canonicalResponse(e.spec);
          out.push({ id: `${t.id}/${seed}${part.label ? ':' + part.label : ''} ${e.id}`, part, want: e.id, response });
          // differentiated instead of integrating, with + c out of habit
          if (a.type === 'integral' && e.spec.type !== 'integral' && typeof response === 'string') out.push({ id: `${t.id}/${seed} ${e.id} + c`, part, want: e.id, response: response + ' + c' });
        }
    }
  return out;
}

describe('common errors', () => {
  const all = cases();
  it('there are plenty to check', () => expect(all.length).toBeGreaterThan(1200));
  it('each is caught as itself, with its feedback, and never marked right', () => {
    const bad = all
      .map(({ id, part, want, response }) => {
        const r = markPart(part, response as never, {});
        return r.verdict !== 'correct' && r.errorId === want ? null : `${id}: ${r.verdict} ${r.errorId ?? '-'}`;
      })
      .filter(Boolean);
    expect(bad).toEqual([]);
  });
  it('lists no empty wrong answers', () => {
    const empty = all.filter(({ part, want }) => part.errors.some((e) => e.id === want && e.spec.type === 'list' && e.spec.items.length === 0)).map((c) => c.id);
    expect(empty).toEqual([]);
  });
});
