/**
 * Typing maths on a keyboard into MathLive, so it comes out the way the plain box reads the same keys.
 * Left alone, MathLive keeps the cursor inside whatever it last made, so:
 *   3/4x        became 3/(4x)        (the x went under the line)
 *   1/x+2       became 1/(x+2)
 *   sqrt(3)/2   became √(3/2)
 *   e^x(x+1)    became e^(x(x+1)), and cos^5(x), log_2(8) the same way
 *   {x : x < 3 or x > 8} came out as {x} : …, as the space bar jumped out of the bracket
 *   } after a fraction or a root was added twice
 * Runs before MathLive sees each key. It needs to know what the cursor is inside, which MathLive keeps to
 * itself; if that ever moves, keys just do what MathLive does (e2e/typing.spec.ts would fail). Only keys from a
 * keyboard: the on-screen keypad's fraction and root buttons make boxes you fill in, and they're left alone.
 */
interface Atom {
  type: string;
  value?: string;
  parent?: Atom;
  parentBranch?: string | [number, number];
  leftSibling?: Atom;
  isLastSibling: boolean;
  leftDelim?: string;
  rightDelim?: string;
}
interface Model {
  position: number;
  at(i: number): Atom | undefined;
}
type Field = HTMLElement & { executeCommand(c: string | [string, ...unknown[]]): boolean; selectionIsCollapsed?: boolean };

const model = (mf: Field) => (mf as unknown as { _mathfield?: { model?: Model } })._mathfield?.model;
const here = (mf: Field) => {
  const m = model(mf);
  return m?.at(m.position);
};
const isBracket = (a?: Atom) => a?.type === 'leftright';
/** typed on a keyboard and not closed yet */
const unfinished = (a?: Atom) => isBracket(a) && (a!.rightDelim === '?' || a!.rightDelim === '.');
const closed = (a?: Atom) => isBracket(a) && !unfinished(a);
const isBrace = (a?: Atom) => isBracket(a) && /^(\{|\\\{|\\lbrace)$/.test(a!.leftDelim ?? '');
const digit = (a: Atom) => a.type === 'mord' && /^[0-9.]$/.test(a.value ?? '');
const letter = (a: Atom) => a.type === 'mord' && /^(\\?[a-zA-Z]+)$/.test(a.value ?? '');
const power = (a?: Atom) => a?.parentBranch === 'superscript' || a?.parentBranch === 'subscript';

/** what's in the branch the cursor is in, up to the cursor */
function before(at: Atom): Atom[] {
  const out: Atom[] = [];
  for (let a: Atom | undefined = at; a && a.type !== 'first'; a = a.leftSibling) out.unshift(a);
  return out;
}

/** fractions made by typing /, as opposed to the keypad's fraction button */
const typedFractions = new WeakSet<Atom>();
/** the last key was a /: the next key finds the cursor in the fraction it made */
let slashTyped = false;

/** Move the cursor out of whatever the key belongs outside of. True if that's all the key should do. */
export function beforeKey(mf: Field, e: KeyboardEvent, isSet: boolean): boolean {
  // before anything else: MathLive selects the empty box of a new fraction, and Shift comes before ( on a keyboard
  const first = here(mf);
  if (slashTyped && first?.parentBranch === 'below' && first.parent?.type === 'genfrac') typedFractions.add(first.parent);
  slashTyped = e.key === '/';
  if (e.metaKey || (e.ctrlKey && !e.altKey) || e.isComposing || e.key.length !== 1 || mf.selectionIsCollapsed === false) return false;
  const k = e.key;
  const out = () => mf.executeCommand('moveAfterParent');
  let at = here(mf);
  if (!at) return false;
  if (k === ' ') return unfinished(at.parent) || isBrace(at.parent);

  // sqrt(3) and e^(2x): the bracket was the whole root or power, so what comes next goes after it
  for (let i = 0; i < 3 && at && closed(at) && at.isLastSibling && before(at).length === 1 && (at.parent?.type === 'surd' || power(at)); i++) {
    if (k === ')' || k === ']' || k === '}') break;
    out();
    at = here(mf);
  }
  if (!at) return false;

  // cos^5(x), e^x(x + 1), log_2(8): a bracket after a small power or base starts the next thing
  if (k === '(' && power(at) && at.isLastSibling) {
    const got = before(at);
    // f^-1(x) too: a minus and digits
    const minus = got.length > 1 && /^[-−]$/.test(got[0].value ?? '') && got.slice(1).every(digit);
    if (got.length && (got.every(digit) || minus || (got.length === 1 && letter(got[0])))) {
      // MathLive puts log's base one level deeper than other subscripts
      while (power(here(mf)) && here(mf)!.isLastSibling) out();
      return false;
    }
  }

  // 2^x3 is 2^x × 3, as in the plain box: a number after a letter power isn't part of it
  if (/^[0-9]$/.test(k) && at.parentBranch === 'superscript' && at.isLastSibling && before(at).length === 1 && letter(at)) {
    out();
    return false;
  }

  // a fraction typed with /: 3/4x is ¾x, and 1/x + 2 is ½ + 2, as in the plain box
  const frac = at.parentBranch === 'below' && at.parent?.type === 'genfrac' && typedFractions.has(at.parent) ? at.parent : null;
  if (frac && at.isLastSibling) {
    const below = before(at);
    const sign = /^[+\-=<>,;]$/.test(k);
    if (below.length && (sign || (below.every(digit) && /^[a-zA-Z(\\]$/.test(k)))) {
      out();
      return false;
    }
  }

  // x < 1/2 ∪ x > 8, (1/2, 8): in a set these never go in a fraction, power or root
  const between = isSet && /^[<>≤≥=,;:U∪∩]$/.test(k);
  if (between || k === ')' || k === ']' || k === '}') {
    let a: Atom | undefined = at;
    let steps = 0;
    while (a?.parent?.parent && !isBracket(a.parent) && a.isLastSibling) {
      a = a.parent;
      steps++;
    }
    if (steps && (between ? !a?.parent?.parent || isBracket(a.parent) : unfinished(a?.parent) && a!.isLastSibling)) for (; steps > 0; steps--) out();
  }
  return false;
}

/** Put a symbol in at the cursor. ∪ goes after the set you're in, not inside it. */
export function insertSymbol(mf: Field, latex: string) {
  const at = here(mf);
  if (latex === '\\cup' && at && isBrace(at.parent) && at.isLastSibling) {
    if (unfinished(at.parent)) mf.executeCommand(['typedText', '}']);
    else mf.executeCommand('moveAfterParent');
  }
  mf.executeCommand(['insert', latex, { focus: true, format: 'latex', selectionMode: 'placeholder' }]);
}
