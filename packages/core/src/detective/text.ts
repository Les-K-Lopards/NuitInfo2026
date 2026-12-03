const QUOTE_MAX = 60;
const SENTENCE_ENDS = new Set(['.', '!', '?', '…']);

/** Minuscules, apostrophes et espaces normalisés : base de toutes les recherches de formules. */
export function normalize(text: string): string {
  return text.toLowerCase().replaceAll('’', "'").replaceAll(' ', ' ').replaceAll(' ', ' ');
}

export function words(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/** Mot nettoyé de sa ponctuation de bord (sans regex : aucune ambiguïté de retour arrière). */
export function bareWord(word: string): string {
  let start = 0;
  let end = word.length;
  while (start < end && !isWordChar(word.charAt(start))) start += 1;
  while (end > start && !isWordChar(word.charAt(end - 1))) end -= 1;
  return word.slice(start, end);
}

function isWordChar(ch: string): boolean {
  return ch.toLowerCase() !== ch.toUpperCase() || (ch >= '0' && ch <= '9') || ch === "'";
}

/** Découpe en phrases sur . ! ? … (les fins multiples « ?! » ne créent pas de phrase vide). */
export function sentences(text: string): string[] {
  const out: string[] = [];
  let current = '';
  for (const ch of text) {
    if (SENTENCE_ENDS.has(ch)) {
      if (current.trim().length > 0) out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) out.push(current.trim());
  return out;
}

export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Coefficient de variation (écart type / moyenne), 0 si non défini. */
export function coefficientOfVariation(values: readonly number[]): number {
  const m = mean(values);
  if (values.length < 2 || m === 0) return 0;
  const variance = mean(values.map((v) => (v - m) ** 2));
  return Math.sqrt(variance) / m;
}

export function countOf(text: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let index = text.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = text.indexOf(needle, index + needle.length);
  }
  return count;
}

/** Extrait lisible autour d'une position, pour citer la réponse dans une raison. */
export function excerpt(text: string, index = 0, max = QUOTE_MAX): string {
  const flat = text.replaceAll('\n', ' ').trim();
  if (flat.length <= max) return flat;
  const safeIndex = Math.min(Math.max(index, 0), flat.length - 1);
  const start = Math.max(0, Math.min(safeIndex - Math.floor(max / 3), flat.length - max));
  const body = flat.slice(start, start + max).trim();
  const prefix = start > 0 ? '…' : '';
  const suffix = start + max < flat.length ? '…' : '';
  return `${prefix}${body}${suffix}`;
}

/** Trois lettres identiques d'affilée (« nooon », « trooop ») — détecté par boucle, pas par regex. */
export function hasLetterStretch(text: string): boolean {
  let run = 1;
  for (let i = 1; i < text.length; i += 1) {
    const ch = text.charAt(i);
    const isLetter = ch.toLowerCase() !== ch.toUpperCase();
    run = isLetter && ch.toLowerCase() === text.charAt(i - 1).toLowerCase() ? run + 1 : 1;
    if (run >= 3) return true;
  }
  return false;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function startsUpper(text: string): boolean {
  const ch = text.trimStart().charAt(0);
  return ch !== ch.toLowerCase();
}

export function endsWithPunctuation(text: string): boolean {
  const last = text.trimEnd().slice(-1);
  return ['.', '!', '?', '…', ')', '»'].includes(last);
}
