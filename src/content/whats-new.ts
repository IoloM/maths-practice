/**
 * What's new: the changes people would notice, newest first, shown on Settings.
 * Add a line when a fix or feature goes live (short and plain; say what changed for the person using it).
 */
export interface NewsItem {
  /** yyyy-mm-dd */
  date: string;
  items: string[];
}

export const WHATS_NEW: NewsItem[] = [
  {
    date: '2027-01-02',
    items: [
      'Mocks and school tests: add yours in Settings. Until it’s done, the home page counts down to it, Work through everything checks just its skills, Topics puts its weakest chapters first and Exams has practice papers on only its chapters.',
      'Get a question wrong and the right answer shows straight away, with See how to do it and Try another like this. Full marks on one that was in your mistake notebook tells you it’s put right.',
      'The home page is shorter, with the main thing to do at the top. The plan asks for 6 reviews a day at most, the most overdue first.',
      'A chapter page starts with its Practise button, and offers just the question types you drop marks on. In the mistake notebook, what went wrong folds away into one line.',
    ],
  },
  {
    date: '2027-01-01',
    items: [
      'Report a problem: press Report on any question (or in a set or mock review) and the marking is checked again straight away. Every report is looked at, and the answer shows up in the app.',
      'If a page crashes, the error is reported by itself.',
      'On a phone, all of a question’s tools now fit on one row.',
    ],
  },
  {
    date: '2026-12-25',
    items: [
      'Sets, mock papers and check-ins read unusually written answers the same way practice does.',
      'Bits the maths box sometimes leaves in an answer are read properly now, and old marks that lost out because of them went up.',
    ],
  },
  {
    date: '2026-12-24',
    items: [
      'On a phone each number box has a ± button, since the iPhone number pad has no minus key. Typing x2 for x² now gets a tip instead of plain “Not correct”.',
      'A number with its unit, £, % or a comma (21,000) still counts as a number.',
      'f(x) =, dy/dx = and x = at the start of an answer are fine, and every common mistake gets its own feedback.',
    ],
  },
  {
    date: '2026-12-16',
    items: ['Sets and unions are read however they’re written.'],
  },
  {
    date: '2026-12-15',
    items: ['Work through everything is a quick check: one question for each skill, skipping skills you’ve already got full marks on. Anything you drop a mark on goes on What to practise.'],
  },
  {
    date: '2026-12-14',
    items: ['Question times count the time you spend working on paper while the app sits in the background.'],
  },
];

export const newsDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
