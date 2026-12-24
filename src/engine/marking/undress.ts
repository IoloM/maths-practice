/**
 * What a student writes round a number that the exam ignores: a unit (61.4 cm, 9.8 m s^-1), a £ sign, "≈",
 * thousands separators (21,000) or a % sign. Taken off before the answer is read, so the number is marked
 * rather than turned down as "invalid".
 */

const BASE = [
  'mm', 'cm', 'km', 'm', 'kg', 'mg', 'g', 'ms', 's', 'mins?', 'minutes?', 'secs?', 'seconds?', 'hrs?', 'hours?', 'h',
  'days?', 'weeks?', 'months?', 'years?', 'yrs?', 'kN', 'N', 'kJ', 'J', 'kW', 'W', 'Pa', 'ml', 'litres?', 'liters?', 'l',
  'rad', 'radians?', 'mph', 'kmh', 'km/h', 'people', 'items?', '(?:sq\\.?|square)\\s*units?', 'units?',
].join('|');
const POWER = String.raw`(?:\s*\^\s*\{?\(?\s*[-−]?\s*[1-3]\s*\)?\}?|[²³]|⁻[¹²³]|\s*squared|\s*cubed)?`;
const UNIT = `(?:${BASE})${POWER}`;
const UNITS = new RegExp(String.raw`^(.*?(?:[\d.)}π]|pi))\s*(?:${UNIT})(?:\s*(?:/|·|\\cdot|\s)?\s*(?:${UNIT}))*\s*$`);
const BASE_ONLY = new RegExp(`^\\s*(?:${BASE})\\s*$`);
// the maths box writes cm as \operatorname{\mathrm{cm}}, and m/s as \frac{61.4m}{s}
const WRAPPED = /\\(?:text|mathrm|operatorname|textrm|mathit)\{([^{}]*)\}/g;
const FRAC_UNIT = new RegExp(String.raw`^\\frac\{(.*?[\d.])\s*(?:${UNIT})\}\{\s*(?:${UNIT})\s*\}$`);
const CURRENCY = /(^|=)\s*([-−]?)\s*(?:£|\$|€|\\pounds|\\mathsterling|\\\$|\\euro)\s*/;
const APPROX = /\\approx|≈|\\simeq|≃|\\sim(?![a-z])|~/;

export interface Undressed {
  /** The answer with the dressing taken off. */
  s: string;
  /** It ended in %: the caller may also try the number as a fraction of 100. */
  percent: boolean;
}

/** `single`: one value is wanted, so a comma in 21,000 is a thousands separator, not a list. */
export function undress(raw: string, single: boolean): Undressed {
  let s = raw.trim();
  for (let i = 0; i < 3; i++) s = s.replace(WRAPPED, (m, w: string) => (BASE_ONLY.test(w) ? ' ' + w.trim() : m));
  s = s.replace(/\\degree\s*rees?\s*$/, '\\degree');
  const fm = FRAC_UNIT.exec(s.replace(/\s+$/, ''));
  if (fm) s = fm[1];
  s = s.replace(/\s+(?:degrees?|deg)\s*$/i, '°').replace(/\s*(?:per\s*cent|percent)\s*$/i, '%');
  let percent = false;
  const pm = /\s*(?:\\%|%)\s*$/.exec(s);
  if (pm) {
    s = s.slice(0, pm.index);
    percent = true;
  }
  const am = APPROX.exec(s);
  if (am) s = s.slice(0, am.index).trim() ? s.slice(0, am.index) + '=' + s.slice(am.index + am[0].length) : s.slice(am.index + am[0].length);
  s = s.replace(/^\s*(?:approx\.?|approximately)\s+/i, '').replace(/^\s*=\s*/, '');
  s = s.replace(CURRENCY, (_m, pre: string, sign: string) => pre + sign);
  const um = UNITS.exec(s);
  if (um) s = um[1];
  // 21,000 or 21 000 (or 21\,000 from the maths box): one number, not two
  s = s.replace(/(^|=)(\s*[-−]?)(\d{1,3}(?:(?:\\,|\\ |\{,\}| )\d{3})+)(?=(?:\.\d+)?\s*$)/, (_m, pre: string, sign: string, n: string) => pre + sign + n.replace(/\D/g, ''));
  if (single) s = s.replace(/(^|=)(\s*[-−]?)(\d{1,3}(?:,\d{3})+)(?=(?:\.\d+)?\s*$)/, (_m, pre: string, sign: string, n: string) => pre + sign + n.replace(/,/g, ''));
  return { s: s.trim() || raw, percent };
}

/** "25" → "0.25", "12.5" → "0.125": the number a percentage stands for, keeping its figures. */
export function per100(n: string): string | null {
  const m = /^\s*([-−]?)\s*(\d*)(?:\.(\d*))?\s*$/.exec(n);
  if (!m || !(m[2] || m[3])) return null;
  const digits = (m[2] ?? '') + (m[3] ?? '');
  const point = (m[2] ?? '').length - 2;
  const d = point <= 0 ? '0.' + '0'.repeat(-point) + digits : digits.slice(0, point) + '.' + digits.slice(point);
  return (m[1] ? '-' : '') + d.replace(/^0+(?=\d)/, '').replace(/\.$/, '');
}
