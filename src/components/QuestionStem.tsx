import { MathText } from './MathText';

/**
 * A question's number and its opening text (the stem), as on an exam paper: the number hangs to the
 * left of the text. The text is laid out in blocks, so a table (or a second paragraph) in it shows.
 */
export function QuestionStem({ n, stem, diagram }: { n: number; stem?: string; diagram?: unknown }) {
  // nothing to introduce: the number goes beside the first part instead (LoneNumber)
  if (!stem && !diagram) return null;
  return (
    <div className="stem">
      <span className="q-num">{n}.</span>
      {stem ? <MathText className="stem-body" src={stem} /> : null}
    </div>
  );
}

/** The number of a question that starts straight away, for its first part's heading. */
export function LoneNumber({ n, stem, diagram, part }: { n: number; stem?: string; diagram?: unknown; part: number }) {
  return part === 0 && !stem && !diagram ? <span className="q-num">{n}.</span> : null;
}
