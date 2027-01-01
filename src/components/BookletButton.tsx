import { lazy, Suspense, useState } from 'react';
import { Icon } from './Icon';

const BookletDialog = lazy(() => import('./BookletDialog'));

/** Opens the exam formula booklet and tables over the page, as you'd have them in the exam. */
export function BookletButton({ className = 'btn btn-small btn-ghost' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Formula booklet" title="The formula booklet and statistical tables">
        <Icon name="scheme" /> <span className="booklet-long">Formula booklet</span>
        <span className="booklet-short">Booklet</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <BookletDialog onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
