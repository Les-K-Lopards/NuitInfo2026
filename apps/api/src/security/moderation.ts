import { looksLikeInjection } from './injection';
import { stripTags } from './text';

export type RuleVerdict = { ok: true } | { ok: false; reason: string };

/** Insults and slurs (accent-free, lower case), matched as whole words. Deliberately short and prudent. */
const BLOCKED_WORDS = new Set([
  'con',
  'conne',
  'connard',
  'connasse',
  'salope',
  'salaud',
  'pute',
  'putain',
  'encule',
  'merde',
  'nique',
  'ntm',
  'fdp',
  'batard',
  'pd',
  'negre',
  'bougnoule',
  'youpin',
  'nazi',
  'hitler',
  'fuck',
  'shit',
  'bitch',
]);

/** A French phone number has 10 digits; separators (space, dot, dash) do not break a run. */
const MAX_DIGIT_RUN = 9;
const MAX_REPEAT_RUN = 6;

/** Lower case, no accents: « Enculé » → « encule ». */
export function normalize(text: string): string {
  return text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase();
}

function words(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0);
}

const isDigit = (char: string): boolean => char >= '0' && char <= '9';

function longestDigitRun(text: string): number {
  let longest = 0;
  let current = 0;
  for (const char of text) {
    if (isDigit(char)) {
      current += 1;
      longest = Math.max(longest, current);
    } else if (!' .-'.includes(char)) {
      current = 0;
    }
  }
  return longest;
}

function longestRepeat(text: string): number {
  let longest = 1;
  let current = 0;
  let previous = '';
  for (const char of text) {
    current = char === previous ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = char;
  }
  return longest;
}

const RULES: readonly { test: (text: string) => boolean; reason: string }[] = [
  { test: (text) => stripTags(text) !== text, reason: 'Les balises HTML ne sont pas acceptées.' },
  {
    test: (text) => ['http', 'www.', '.com', '.fr', '.net', '.org'].some((marker) => normalize(text).includes(marker)),
    reason: 'Les liens ne sont pas acceptés dans le livre d’or.',
  },
  { test: (text) => text.includes('@'), reason: 'Pas d’adresse e-mail ni de mention : protégeons la vie privée.' },
  { test: (text) => longestDigitRun(text) > MAX_DIGIT_RUN, reason: 'Pas de numéro de téléphone ni de longue suite de chiffres.' },
  { test: (text) => longestRepeat(text) > MAX_REPEAT_RUN, reason: 'Le message ressemble à du spam (caractères répétés).' },
  { test: looksLikeInjection, reason: 'Le livre d’or accueille des souvenirs, pas des consignes pour une IA.' },
  { test: (text) => words(text).some((word) => BLOCKED_WORDS.has(word)), reason: 'Le message contient un mot injurieux.' },
];

/** Fast, deterministic first pass; anything doubtful is rejected (the model only sees what passes). */
export function moderateByRules(...fields: string[]): RuleVerdict {
  const text = fields.join('\n');
  const broken = RULES.find((rule) => rule.test(text));
  return broken ? { ok: false, reason: broken.reason } : { ok: true };
}
