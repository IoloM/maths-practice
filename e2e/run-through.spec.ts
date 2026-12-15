/** Work through everything: one button, one question for each skill, and a list of what to practise. */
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
/** answer it right, or give up on it */
async function answer(page: Page, right: boolean) {
  const q = await onScreen(page);
  if (right) {
    await page.getByLabel('Answer for the question').fill(String(answerFor(q.id, q.seed)));
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Full marks' }).first()).toBeVisible();
  } else await page.getByRole('button', { name: 'Give up & show solutions' }).click();
  return q;
}
/** press the button and wait for a different question */
async function move(page: Page, button: string, from: { id: string; seed: number }) {
  await page.getByRole('button', { name: button, exact: true }).click();
  await expect(page.locator(`[data-question="${from.id}:${from.seed}"]`)).toHaveCount(0);
  return onScreen(page);
}
type Row = { id: string; full: boolean; setId?: string };
/** put finished questions straight into the app's storage */
async function seed(page: Page, rows: Row[]) {
  const bank = JSON.parse(readFileSync('src/content/bank-index.json', 'utf8')) as { templates: BankEntry[] };
  const now = Date.now();
  const attempts = rows.map((r, i) => {
    const t = bank.templates.find((x) => x.id === r.id)!;
    const at = now - 1e7 + i * 1000;
    return { templateId: t.id, seed: 900000 + i, family: t.family, spec: t.spec, chapter: t.chapter, difficulty: t.difficulty, mode: 'practice', setId: r.setId ?? 'through-1', startedAt: at - 500, finishedAt: at, durationMs: 500, marks: t.marks, parts: [{ label: '', response: null, auto: { score: r.full ? t.marks : 0, max: t.marks, verdict: 'correct' }, self: null, hints: 0 }], gaveUp: false };
  });
  await page.evaluate(
    (xs) =>
      new Promise<void>((ok, no) => {
        const open = indexedDB.open('maths-practice');
        open.onerror = () => no(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('attempts', 'readwrite');
          for (const x of xs) tx.objectStore('attempts').add(x);
          tx.oncomplete = () => ok();
          tx.onerror = () => no(tx.error);
        };
      }),
    attempts,
  );
}

test('one question for each skill; a dropped mark goes on the list and you still move on', async ({ page }) => {
  await page.goto('./');
  const card = page.getByRole('region', { name: 'Work through everything' });
  await expect(card.getByText(/one question for each skill/)).toBeVisible();
  await card.getByRole('link', { name: 'Start' }).click();
  await expect(page.getByText(/^Pure Year 1 › 1 Algebraic expressions › 1\.4/)).toBeVisible();
  await expect(page.getByText(/^0 of \d+ skills checked · 0 known · 0 to practise/)).toBeVisible();

  // full marks: that skill is known, and the next question is another skill
  await expect(page.getByRole('heading', { name: 'Laws of indices' })).toBeVisible();
  const first = await answer(page, true);
  await expect(page.getByText(/goes on your list to practise/)).toHaveCount(0);
  const second = await move(page, 'Next skill', first);
  await expect(page.getByRole('heading', { name: 'Laws of indices' })).toHaveCount(0);
  await expect(page.getByText(/^1 of \d+ skills checked · 1 known · 0 to practise/)).toBeVisible();

  // leaving half way: the same question is there next time
  await page.reload();
  expect(await onScreen(page)).toEqual(second);

  // no marks: on the list, and on to the next skill
  await answer(page, false);
  await expect(page.getByText(/^Without full marks, .* goes on your list to practise\.$/)).toBeVisible();
  const third = await move(page, 'Next skill', second);
  expect([first.id, second.id]).not.toContain(third.id);
  await expect(page.getByText(/^2 of \d+ skills checked · 1 known · 1 to practise/)).toBeVisible();

  // skip one, and bring it back
  const fourth = await move(page, 'Skip', third);
  await expect(page.getByText(/^2 of \d+ skills checked .* 1\sskipped/)).toBeVisible();
  await page.getByRole('button', { name: 'Bring it back now' }).click();
  await expect(page.locator(`[data-question="${third.id}:${third.seed}"]`)).toBeVisible();
  expect(await move(page, 'Skip', third)).toMatchObject({ id: fourth.id });

  // home says how far you are, and takes you to the list
  await page.goto('./#/');
  await expect(card.getByText(/^2 of \d+ skills checked · 1 known · next: \d\.\d/)).toBeVisible();
  await card.getByRole('link', { name: '1 to practise' }).click();
  await expect(page.getByText('What to practise (1)')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Practise Solve an equation by writing both sides/ })).toBeVisible();
});

test('practising a skill on the list takes it off with full marks', async ({ page }) => {
  await page.goto('./#/all');
  await onScreen(page);
  await seed(page, [{ id: 'p1.1.expand-surd-brackets', full: false }]);
  await page.goto('./#/');
  await page.reload();
  await page.getByRole('link', { name: '1 to practise' }).click();
  await page.getByRole('link', { name: 'Practise Simplifying surds' }).click();
  await expect(page.getByRole('heading', { name: 'Simplifying surds', level: 1 })).toBeVisible();

  // not full marks: more of the same skill
  await expect(page.getByText(/^question #\d+/).or(page.getByLabel('Answer for the question'))).toBeVisible();
  await page.getByRole('button', { name: 'Give up & show solutions' }).click();
  await expect(page.getByText(/is off your list/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Next question', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Give up & show solutions' })).toBeVisible();

  // full marks somewhere on a question as hard: the list is clear
  await seed(page, [{ id: 'p1.1.expand-surd-brackets', full: true, setId: 'elsewhere' }]);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Simplifying surds is off your list' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Work through everything' }).click();
  await onScreen(page);
  await expect(page.getByText(/^1 of \d+ skills checked · 1 known · 0 to practise/)).toBeVisible();
});

test('leaves out a skill you already got full marks on somewhere else', async ({ page }) => {
  await page.goto('./#/all');
  const a = await onScreen(page);
  // another question type that tests the same skill
  await page.goto('./#/q/p1.1.simplify-index-laws/5');
  await expect(page.getByText('question #5')).toBeVisible();
  await page.getByLabel('Answer for the question').fill(String(answerFor('p1.1.simplify-index-laws', 5)));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Full marks, no hints!' })).toBeVisible();
  await page.goto('./#/');
  const card = page.getByRole('region', { name: 'Work through everything' });
  await expect(card.getByText(/^1 of \d+ skills checked/)).toBeVisible();
  await card.getByRole('link', { name: 'Carry on' }).click();
  expect((await onScreen(page)).id).not.toBe(a.id);
  await expect(page.getByText('1 is left out because you’d already got full marks on it.')).toBeVisible();

  // starting again brings it back
  page.once('dialog', (d) => void d.accept());
  await page.getByText('All chapters').click();
  await page.getByRole('button', { name: 'Start again from the beginning' }).click();
  await expect(page.getByText(/^0 of \d+ skills checked/)).toBeVisible();
  expect((await onScreen(page)).id).toBe(a.id);
});

test('carry on from a chapter you choose, and start again', async ({ page }) => {
  await page.goto('./#/all');
  const first = await answer(page, true);
  await move(page, 'Next skill', first);
  await page.getByText('All chapters').click();
  await page.getByRole('button', { name: /^Go to Trigonometric functions/ }).click();
  await expect(page.getByText(/^Pure Year 2 › 6 Trigonometric functions › 6\.1/)).toBeVisible();
  expect((await onScreen(page)).id).toMatch(/^p2\.6\./);

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Start again from the beginning' }).click();
  await expect(page.getByText(/^Pure Year 1 › 1 Algebraic expressions › 1\.4/)).toBeVisible();
  await expect(page.getByText(/^0 of \d+ skills checked/)).toBeVisible();
});

test('the end: what you know, what to practise, and what you skipped', async ({ page }) => {
  const bank = JSON.parse(readFileSync('src/content/bank-index.json', 'utf8')) as { templates: BankEntry[] };
  const types = bank.templates.filter((t) => !t.fixed);
  const [lastId, missedId] = ['p1.7.proof-by-exhaustion', 'p1.5.straight-line-model'];
  await page.goto('./#/all');
  await onScreen(page);
  // full marks on every type but two, one of them missed in the check
  await seed(page, [...types.filter((t) => t.id !== lastId && t.id !== missedId).map((t) => ({ id: t.id, full: true })), { id: missedId, full: false }]);
  await page.reload();
  expect((await onScreen(page)).id).toBe(lastId);
  await expect(page.getByText(/^\d+ of \d+ skills checked · \d+ known · 1 to practise/)).toBeVisible();

  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'That’s every skill except the ones you skipped' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Practise Straight-line models in context' })).toBeVisible();
  await page.getByRole('button', { name: 'Do the skipped one' }).click();
  expect((await onScreen(page)).id).toBe(lastId);
  await answer(page, false);
  await page.getByRole('button', { name: 'Next skill', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'That’s every skill checked' })).toBeVisible();
  await page.getByRole('link', { name: 'Practise all 2' }).click();
  await expect(page.getByRole('heading', { name: 'What to practise', level: 1 })).toBeVisible();
});
