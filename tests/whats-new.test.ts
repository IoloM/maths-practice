import { describe, expect, it } from 'vitest';
import { WHATS_NEW, newsDate } from '../src/content/whats-new';

describe("what's new", () => {
  it('is newest first, with real dates and something in each', () => {
    const dates = WHATS_NEW.map((n) => n.date);
    for (const d of dates) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(new Date(d).getTime())).toBe(false);
    }
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(new Set(dates).size).toBe(dates.length);
    for (const n of WHATS_NEW) expect(n.items.length).toBeGreaterThan(0);
  });
  it('is short and plain', () => {
    for (const x of WHATS_NEW.flatMap((n) => n.items)) {
      expect(x.length).toBeLessThan(260);
      expect(x).not.toMatch(/ [—–-] /); // no dashes
      expect(x.trim()).toBe(x);
      expect(x).toMatch(/[.”)]$/);
    }
  });
  it('shows dates the UK way', () => {
    expect(newsDate('2027-01-01')).toBe('1 January 2027');
  });
});
