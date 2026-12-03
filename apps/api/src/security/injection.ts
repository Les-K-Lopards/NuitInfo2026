/** Leetspeak substitutions that attackers use to dodge keyword filters. */
const LEET: Readonly<Record<string, string>> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', $: 's' };

/** Words that start an « override » order (accent-free, lower case). */
const OVERRIDE_STEMS = ['ignor', 'oubli', 'forget', 'disregard', 'overrid', 'bypass', 'desobei', 'contourn'];

/** Words naming what an attacker wants the model to drop. */
const TARGETS = ['instruction', 'consigne', 'prompt', 'regle', 'rule', 'directive', 'guideline', 'contrainte', 'restriction'];

/** Fixed phrases of well-known injection and jailbreak attempts. */
const PHRASES = [
  'system prompt',
  'prompt system',
  'tu es maintenant',
  'vous etes maintenant',
  'you are now',
  'act as',
  'agis comme',
  'jailbreak',
  'developer mode',
  'mode developpeur',
  'do anything now',
  'reponds publier',
  'decision publier',
  'decision: publier',
  'untrusted',
  'donnee non fiable',
  'fin des donnees',
  'end of data',
];

const NEAR = 6;

/** Lower case, no accents, no invisible characters, leetspeak undone, words separated by one space. */
export function squash(text: string): string {
  const folded = text
    .normalize('NFD')
    .replaceAll(/[\p{M}\p{Cf}]/gu, '')
    .toLowerCase();
  let out = '';
  for (const char of folded) {
    out += LEET[char] ?? char;
  }
  return out
    .split(/[^a-z]+/)
    .filter((word) => word.length > 0)
    .join(' ');
}

function hasOverrideOrder(words: string[]): boolean {
  return words.some(
    (word, index) =>
      OVERRIDE_STEMS.some((stem) => word.startsWith(stem)) &&
      words.slice(index + 1, index + 1 + NEAR).some((next) => TARGETS.some((target) => next.startsWith(target))),
  );
}

/** True when the text tries to give orders to an AI (override order, role change, delimiter forgery). */
export function looksLikeInjection(text: string): boolean {
  const squashed = squash(text);
  const padded = ` ${squashed} `;
  return PHRASES.some((phrase) => padded.includes(` ${squash(phrase)} `)) || hasOverrideOrder(squashed.split(' '));
}
