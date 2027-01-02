/** A mock or school test: set up from a link or by hand, then the home page, Work through everything, Topics and Exams keep to its chapters. */
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { answerFor, plainInput } from './helpers';

const Q = 'p1.13.definite-polynomial';
const DAY = 86_400_000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const axe = async (page: Page, label: string) => {
  await page.waitForTimeout(300);
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).exclude('.katex-mathml').analyze();
  expect(
    res.violations.filter((v) => v.impact !== 'minor').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    label,
  ).toEqual([]);
};

test.beforeEach(async ({ page }) => plainInput(page));

test('a mock from a link: its countdown, a check of just its skills, its weakest topics and its own practice papers', async ({ page }) => {
  const date = iso(new Date(Date.now() + 11 * DAY));
  await page.goto(`./#/settings?mock=Pure%20mock&date=${date}&ch=P1,P2.1-7`);
  const editor = page.getByRole('form', { name: 'Add a mock or test' });
  await expect(editor).toBeVisible();
  await expect(editor.getByLabel('Name')).toHaveValue('Pure mock');
  await expect(editor.getByLabel('Date')).toHaveValue(date);
  await expect(editor).toContainText('21 chapters: Pure Year 1 and Pure Year 2 chapters 1 to 7');
  await expect(editor.getByRole('checkbox', { name: /Integration/ }).first()).toBeChecked();
  await expect(editor.getByRole('checkbox', { name: /Parametric equations/ })).not.toBeChecked();
  await axe(page, 'mock editor');
  await editor.getByRole('button', { name: 'Save' }).click();
  const list = page.locator('.mock-list');
  await expect(list).toContainText('Pure mock');
  await expect(list).toContainText('11 days to go');

  // the same link again changes it rather than adding it twice
  await page.goto(`./#/settings?mock=Pure%20mock&date=${date}&ch=P1,P2.1-7`);
  await expect(page.getByRole('form', { name: 'Change Pure mock' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.mock-list > li')).toHaveCount(1);

  // home: counting down to it, and checking just its skills
  await page.goto('./');
  const countdown = page.getByRole('region', { name: 'Exam countdown' });
  await expect(countdown.locator('.countdown-days')).toHaveText('11');
  await expect(countdown).toContainText('days to your Pure mock');
  await expect(countdown).toContainText('Pure Year 1 and Pure Year 2 chapters 1 to 7');
  const run = page.getByRole('region', { name: 'Work through your Pure mock' });
  await expect(run).toContainText('A quick check of the 21 chapters in your Pure mock');
  await axe(page, 'home with a mock');
  await run.getByRole('link', { name: 'Start' }).click();

  // work through: just the mock, or everything
  await expect(page.getByRole('heading', { name: 'Work through your Pure mock' })).toBeVisible();
  const scope = page.getByRole('group', { name: 'What to check' });
  await expect(scope.getByRole('button', { name: /^Only your Pure mock/ })).toHaveAttribute('aria-pressed', 'true');
  await axe(page, 'work through a mock');
  await scope.getByRole('button', { name: 'Everything' }).click();
  await expect(page.getByRole('heading', { name: 'Work through everything' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Work through everything' })).toBeVisible();
  await page.getByRole('group', { name: 'What to check' }).getByRole('button', { name: /^Only your Pure mock/ }).click();
  await expect(page.getByRole('heading', { name: 'Work through your Pure mock' })).toBeVisible();

  // topics: its chapters, weakest first
  await page.goto('./#/topics?view=mock');
  await expect(page.getByRole('tab', { name: 'Pure mock' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Your Pure mock: weakest first' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Parametric equations/ })).toHaveCount(0);
  await axe(page, 'topics for a mock');
  await page.getByRole('link', { name: 'Mix questions from all of it' }).click();
  await expect(page.getByRole('heading', { name: 'Mixed practice: your Pure mock' })).toBeVisible();

  // exams: practice papers on only its chapters
  await page.goto('./#/exams');
  const card = page.getByRole('region', { name: 'Your Pure mock' });
  await expect(card).toContainText('Pure Year 1 and Pure Year 2 chapters 1 to 7');
  await axe(page, 'exams with a mock');
  await card.getByRole('button', { name: 'Start Pure mock: practice half paper' }).click();
  await expect(page.getByRole('button', { name: /Start — the timer begins now/ })).toBeVisible();
  await expect(page.getByText('Pure mock: practice half paper').first()).toBeVisible();

  // taking it off puts everything back
  await page.goto('./#/settings?at=mocks');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Take Pure mock off' }).click();
  await expect(page.locator('.mock-list')).toHaveCount(0);
  await page.goto('./');
  await expect(page.getByRole('region', { name: 'Work through everything' })).toBeVisible();
});

test('a mock added by hand needs a name, a date and its chapters', async ({ page }) => {
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Add a mock or test' }).click();
  const editor = page.getByRole('form', { name: 'Add a mock or test' });
  const save = editor.getByRole('button', { name: 'Save' });
  await expect(save).toBeDisabled();
  await editor.getByLabel('Name').fill('Stats test');
  await editor.getByLabel('Date').fill(iso(new Date(Date.now() + 20 * DAY)));
  await expect(save).toBeDisabled();
  await editor.getByRole('button', { name: 'All of Statistics Year 1' }).click();
  await expect(editor).toContainText('Statistics Year 1');
  await editor.getByRole('checkbox', { name: /Probability/ }).first().uncheck();
  await expect(editor).toContainText('Statistics Year 1 chapters');
  await save.click();
  await expect(page.locator('.mock-list')).toContainText('Stats test');
  await page.goto('./');
  await expect(page.getByRole('region', { name: 'Exam countdown' })).toContainText('days to your Stats test');
});

test('a wrong answer shows the right answer, how to do it, and another like it to try', async ({ page }) => {
  await page.goto(`./#/practice?t=${Q}`);
  await page.getByLabel('Answer for the question').fill('12345');
  await page.getByRole('button', { name: 'Check' }).click();
  const feedback = page.getByRole('status').filter({ hasText: 'Incorrect' });
  await expect(feedback).toContainText('Answer:');
  // the lone "Not correct." adds nothing once the answer is shown
  await expect(feedback).not.toContainText('Not correct.');
  await expect(page.getByRole('button', { name: /Show worked solution/ })).toHaveCount(0);
  await feedback.getByRole('button', { name: 'See how to do it' }).click();
  await expect(page.getByText('Worked solution', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Hide worked solution/ })).toBeVisible();
  await page.getByRole('button', { name: 'Try another like this' }).click();
  await expect(page.getByRole('heading', { name: 'Exact value of a definite integral' })).toBeVisible();
  await expect(page.getByLabel('Answer for the question')).toHaveValue('');
  await expect(page.getByText('Incorrect')).toHaveCount(0);
});

test('full marks on a question type in the mistake notebook says it is put right', async ({ page }) => {
  await page.goto(`./#/q/${Q}/2`);
  await page.getByLabel('Answer for the question').fill('12345');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Incorrect')).toBeVisible();
  await page.goto(`./#/q/${Q}/3`);
  await page.getByLabel('Answer for the question').fill(String(answerFor(Q, 3)));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Put right: off your mistake list')).toBeVisible();
  // not for one that was never on the list
  await page.goto(`./#/q/p1.1.simplify-index-laws/5`);
  await page.getByLabel('Answer for the question').fill(String(answerFor('p1.1.simplify-index-laws', 5)));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText(/Full marks/)).toBeVisible();
  await expect(page.getByText('Put right: off your mistake list')).toHaveCount(0);
});

test('a chapter offers just the question types you drop marks on', async ({ page }) => {
  await page.goto(`./#/q/${Q}/2`);
  await page.getByLabel('Answer for the question').fill('12345');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Incorrect')).toBeVisible();
  await page.goto('./#/chapter/P1.13');
  const main = page.getByRole('region', { name: 'Practise this chapter' });
  await expect(main).toContainText('1 dropping marks');
  await main.getByRole('link', { name: 'Just the one you’re dropping marks on' }).click();
  await expect(page.getByRole('heading', { name: 'Exact value of a definite integral' })).toBeVisible();
});
