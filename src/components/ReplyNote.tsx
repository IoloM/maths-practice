import { useEffect, useState } from 'react';
import { onReports, unseenReplies } from '../lib/problems';
import { href } from '../router';
import { Icon } from './Icon';

/** On the home page: a problem you reported has been answered (until you've seen the answer). */
export function ReplyNote() {
  const [n, setN] = useState(() => unseenReplies().length);
  useEffect(() => onReports(() => setN(unseenReplies().length)), []);
  if (!n) return null;
  return (
    <aside aria-label="Answers to your reports">
      <div className="guest-note due-note" role="status">
        <Icon name="chat" size={16} />
        <span>{n === 1 ? 'A problem you reported has been answered.' : `${n} problems you reported have been answered.`}</span>
        <a className="btn btn-small btn-primary" href={href('/problems')}>
          See {n === 1 ? 'the answer' : 'the answers'}
        </a>
      </div>
    </aside>
  );
}
