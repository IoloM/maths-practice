import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../../lib/settings';
import { beforeKey, insertSymbol } from './typing';

let loading: Promise<unknown> | null = null;
let loaded = false;
export function loadMathLive(): Promise<unknown> {
  if (!loading)
    loading = import('./mathlive-setup').then((m) => {
      m.setup();
      loaded = true;
    });
  return loading;
}

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'math-field': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        'math-virtual-keyboard-policy'?: string;
        'smart-mode'?: string;
        'smart-fence'?: string;
        'default-mode'?: string;
        'read-only'?: boolean | string;
      };
    }
  }
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  /** the answer is a set of values of v: a typed U becomes ∪, and there are buttons for symbols a keyboard hasn't got */
  sets?: { v: string };
}

/** label, what it's called, LaTeX for the maths box, text for the plain box (¦ is where the cursor goes) */
const symbols = (v: string): [string, string, string, string][] => [
  ['⩽', 'less than or equal to', '\\le', '≤'],
  ['⩾', 'greater than or equal to', '\\ge', '≥'],
  ['or', 'or', '\\text{ or }', ' or '],
  ['∪', 'union', '\\cup', ' ∪ '],
  ['∞', 'infinity', '\\infty', '∞'],
  [`{${v} : }`, 'set notation', `\\left\\lbrace ${v === 'θ' ? '\\theta' : v}:#0\\right\\rbrace`, `{${v} : ¦}`],
];

type MF = HTMLElement & { value: string; mathVirtualKeyboardPolicy: string; smartMode: boolean; inlineShortcuts: Record<string, string>; menuItems: unknown[]; executeCommand(c: string | [string, ...unknown[]]): boolean };

/** MathLive field, lazy-loaded; until it loads (or if the user prefers) a plain text box that accepts typed maths. */
export function MathField({ value, onChange, onEnter, ariaLabel, placeholder, disabled, id, sets }: Props) {
  const { settings } = useSettings();
  const plain = settings.input === 'plain';
  const [ready, setReady] = useState(loaded);
  const [failed, setFailed] = useState(false);
  const ref = useRef<MF | null>(null);
  const plainBox = useRef<HTMLInputElement | null>(null);
  /** the plain box had the focus when MathLive replaced it: give the focus to the new field */
  const refocus = useRef(false);
  const cb = useRef({ onChange, onEnter });
  cb.current = { onChange, onEnter };
  /** where the cursor goes once the plain box shows the text a symbol button put in */
  const cursorAfter = useRef<number | null>(null);
  // straight after React puts the new text in, before the next key can land: later (a frame on) and
  // keys typed quickly on a slow phone went to the end of the box
  useLayoutEffect(() => {
    const c = cursorAfter.current;
    const box = plainBox.current;
    if (c === null || !box) return;
    cursorAfter.current = null;
    box.focus();
    box.setSelectionRange(c, c);
  });

  useEffect(() => {
    if (plain || ready) return;
    let alive = true;
    loadMathLive()
      .then(() => {
        if (!alive) return;
        refocus.current = !!plainBox.current && document.activeElement === plainBox.current;
        setReady(true);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [plain, ready]);

  useEffect(() => {
    const mf = ref.current;
    if (!mf || !ready || plain) return;
    if (mf.value !== value) mf.value = value;
  }, [value, ready, plain]);

  const isSet = !!sets;
  useEffect(() => {
    const mf = ref.current;
    if (!mf || !ready || plain) return;
    mf.smartMode = false;
    if (isSet) mf.inlineShortcuts = { ...mf.inlineShortcuts, U: '\\cup' };
    try {
      mf.menuItems = [];
    } catch {
      /* older versions */
    }
    const onInput = () => cb.current.onChange(mf.value);
    // before MathLive sees the key
    const onBracket = (e: KeyboardEvent) => {
      if (!beforeKey(mf, e, isSet)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        cb.current.onEnter?.();
      }
    };
    mf.addEventListener('input', onInput);
    mf.addEventListener('keydown', onKey);
    mf.addEventListener('keydown', onBracket, true);
    if (refocus.current) {
      refocus.current = false;
      mf.focus();
    }
    return () => {
      mf.removeEventListener('input', onInput);
      mf.removeEventListener('keydown', onKey);
      mf.removeEventListener('keydown', onBracket, true);
    };
  }, [ready, plain, isSet]);

  const insert = (latex: string, text: string) => {
    if (ref.current) return insertSymbol(ref.current, latex);
    const box = plainBox.current;
    if (!box) return;
    let [from, to] = [box.selectionStart ?? value.length, box.selectionEnd ?? value.length];
    // ∪ goes after the set you're in, not inside it
    if (latex === '\\cup' && from === to && value[to] === '}') from = to = to + 1;
    const cursor = from + (text.includes('¦') ? text.indexOf('¦') : text.length);
    const next = value.slice(0, from) + text.replace('¦', '') + value.slice(to);
    if (next === value) return box.setSelectionRange(cursor, cursor);
    cursorAfter.current = cursor;
    onChange(next);
  };
  const keys = sets && !disabled && (
    <div className="set-keys" role="group" aria-label="Symbols for this answer">
      {symbols(sets.v).map(([label, name, latex, text]) => (
        // keep the cursor in the box
        <button key={name} type="button" className="btn btn-small" aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(latex, text)}>
          {label}
        </button>
      ))}
    </div>
  );

  if (plain || !ready || failed) {
    return (
      <>
        <input
          ref={plainBox}
          id={id}
          className="text-answer"
          type="text"
          value={value}
          disabled={disabled}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={ariaLabel}
          placeholder={placeholder ?? 'e.g. 3x^2 + 2/x, sqrt(5), pi/4'}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnter?.();
          }}
        />
        {keys}
      </>
    );
  }
  return (
    <>
      <math-field
        id={id}
        ref={(el) => {
          ref.current = el as MF | null;
        }}
        aria-label={ariaLabel}
        math-virtual-keyboard-policy="auto"
        read-only={disabled ? 'true' : undefined}
      />
      {keys}
    </>
  );
}
