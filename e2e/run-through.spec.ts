/** Work through everything: one button, every question type in order, one more like it when you drop a mark. */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { BankEntry } from '../src/content/bank-meta';
import { answerFor, plainInput } from './helpers';

test.beforeEach(async ({ page }) => plainInput(page));

const onScreen = async (page: Page) => {
  const q = page.locator('[data-question]');
  await expect(q).toBeVisible();
  const [id, seed] = (await q.getAttribute('data-question'))!.split(':');
  return { id, seed: Number(seed) };
};
async function answer(page: Page, right: boolean) {
  const q = await onScreen(page);
  await page.getByLabel('Answer for the question').fill(right ? String(answerFor(q.id, q.seed)) : '12345');
  await page.getByRole('button', { name: 'Check' }).click();
  return q;
}
/** press the button and wait for a different question */
async function move(page: Page, button: string, from: { id: string; seed: number }) {
  await page.getByRole('button', { name: button, exact: true }).click();
  await expect(page.locator(`[data-question="${from.id}:${from.seed}"]`)).toHaveCount(0);
  return onScreen(page);
}

test('one of each type in order, with one more after a dropped mark, and it remembers where you are', async ({ page }) => {
  await page.goto('./');
  const card = page.getByRole('region', { name: 'Work through everything' });
  await card.getByRole('link', { name: 'Start' }).click();
  await expect(page.getByText('Pure Year 1 › 1 Algebraic expressions › 1.1 Index laws')).toBeVisible();
  await expect(page.getByText(/^0 of \d+ question types done/)).toBeVisible();

  // full marks: the next type
  const first = await answer(page, true);
  const second = await move(page, 'Next question type', first);
  expect(second.id).not.toBe(first.id);
  await expect(page.getByText(/^1 of \d+ question types done · 1 with full marks/)).toBeVisible();

  // marks dropped: another of the same type, and only one
  await answer(page, false);
  const again = await move(page, 'Try another like this', second);
  expect(again.id).toBe(second.id);
  expect(again.seed).not.toBe(second.seed);
  await expect(page.getByText(/Second go\. You got 0\/\d+ on the first/)).toBeVisible();

  // leaving half way: the same question is there next time
  await page.reload();
  expect(await onScreen(page)).toEqual(again);
  await expect(page.getByText(/Second go\./)).toBeVisible();

  // wrong again: on to the next type anyway
  await answer(page, false);
  const third = await move(page, 'Next question type', again);
  expect([first.id, second.id]).not.toContain(third.id);
  await expect(page.getByText(/Second go\./)).toHaveCount(0);
  await expect(page.getByText(/^2 of \d+ question types done · 1 with full marks/)).toBeVisible();

  // skip one
  const fourth = await move(page, 'Skip', third);
  expect(fourth.id).not.toBe(third.id);
  await expect(page.getByText(/with full marks · 1\sskipped/)).toBeVisible();

  // by mistake: the same question comes back
  await page.getByRole('button', { name: 'Bring it back now' }).click();
  await expect(page.locator(`[data-question="${third.id}:${third.seed}"]`)).toBeVisible();
  await expect(page.getByText(/\d\sskipped/)).toHaveCount(0);
  expect(await move(page, 'Skip', third)).toMatchObject({ id: fourth.id });

  // home says how far you are
  await page.goto('./#/');
  await expect(card.getByText(/^2 of \d+ question types done · next: 1\.\d/)).toBeVisible();
  await card.getByRole('link', { name: 'Carry on' }).click();
  expect((await onScreen(page)).id).toBe(fourth.id);
});

test('leaves out a type you already got full marks on somewhere else', async ({ page }) => {
  await page.goto('./#/all');
  const a = await onScreen(page);
  await page.goto(`./#/q/${a.id}/5`);
  await expect(page.getByText('question #5')).toBeVisible();
  await page.getByLabel('Answer for the question').fill(String(answerFor(a.id, 5)));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Full marks, no hints!' })).toBeVisible();
  await page.goto('./#/');
  const card = page.getByRole('region', { name: 'Work through everything' });
  await expect(card.getByText(/^1 of \d+ question types done/)).toBeVisible();
  await card.getByRole('link').click();
  expect((await onScreen(page)).id).not.toBe(a.id);
  await expect(page.getByText('1 is left out because you’d already got full marks on it.')).toBeVisible();

  // starting again brings it back
  page.once('dialog', (d) => void d.accept());
  await page.getByText('All chapters').click();
  await page.getByRole('button', { name: 'Start again from the beginning' }).click();
  await expect(page.getByText(/^0 of \d+ question types done/)).toBeVisible();
  expect((await onScreen(page)).id).toBe(a.id);
});

test('carry on from a chapter you choose, and start again', async ({ page }) => {
  await page.goto('./#/all');
  const first = await answer(page, true);
  await move(page, 'Next question type', first);
  await page.getByText('All chapters').click();
  await page.getByRole('button', { name: /^Go to Trigonometric functions/ }).click();
  await expect(page.getByText(/^Pure Year 2 › 6 Trigonometric functions › 6\.1/)).toBeVisible();
  expect((await onScreen(page)).id).toMatch(/^p2\.6\./);

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Start again from the beginning' }).click();
  await expect(page.getByText('Pure Year 1 › 1 Algebraic expressions › 1.1 Index laws')).toBeVisible();
  await expect(page.getByText(/^0 of \d+ question types done/)).toBeVisible();
});

test('the end: what is left, one more go at each type without full marks, then done', async ({ page }) => {
  const bank = JSON.parse(readFileSync('src/content/bank-index.json', 'utf8')) as { templates: BankEntry[] };
  const order = bank.templates.filter((t) => !t.fixed);
  const [missed, last] = [order[2], order[order.length - 1]];
  await page.goto('./#/all');
  await onScreen(page);
  // everything answered but the last one; the third type twice without full marks
  const now = Date.now();
  const gone = [...order.slice(0, -1), missed].map((t, i) => {
    const score = t === missed ? 0 : t.marks;
    const at = now - 1e7 + i * 1000;
    return { templateId: t.id, seed: 900000 + i, family: t.family, spec: t.spec, chapter: t.chapter, difficulty: t.difficulty, mode: 'practice', setId: 'through-1', startedAt: at - 500, finishedAt: at, durationMs: 500, marks: t.marks, parts: [{ label: '', response: null, auto: { score, max: t.marks, verdict: 'correct' }, self: null, hints: 0 }], gaveUp: false };
  });
  await page.evaluate(
    (rows) =>
      new Promise<void>((ok, no) => {
        const open = indexedDB.open('maths-practice');
        open.onerror = () => no(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('attempts', 'readwrite');
          for (const r of rows) tx.objectStore('attempts').add(r);
          tx.oncomplete = () => ok();
          tx.onerror = () => no(tx.error);
        };
      }),
    gone,
  );
  await page.reload();
  expect((await onScreen(page)).id).toBe(last.id);
  const n = order.length;
  await expect(page.getByText(`${n - 1} of ${n} question types done · ${n - 2} with full marks`)).toBeVisible();

  // skipping the last one ends it, and offers both things left
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'That’s every question type except the ones you skipped' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Do the skipped one' })).toBeVisible();
  await page.getByRole('button', { name: 'Go back to the one without full marks' }).click();
  expect((await onScreen(page)).id).toBe(missed.id);
  await expect(page.getByText(`One more go. You got 0/${missed.marks} last time.`)).toBeVisible();
});
