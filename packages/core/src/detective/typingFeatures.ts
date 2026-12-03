import type { Evidence, TypingSignals } from './contract';
import { round1 } from './text';
import { applyRules, toEvidence, type Rule } from './evidence';
import { ASSISTIVE_FACTOR, WEIGHTS } from './weights';

export interface TypingContext {
  signals: TypingSignals;
  length: number;
  typedChars: number;
  activeMs: number;
}

const noTypingRule: Rule<TypingContext> = ({ signals, length }) => {
  if (length === 0 || signals.keystrokes > 0 || signals.pastes > 0) return null;
  return { key: 'no-typing', weight: WEIGHTS.noTyping, label: `${length} caractères apparus sans une seule frappe ni collage` };
};

const pasteRule: Rule<TypingContext> = ({ signals, length }) => {
  if (signals.pastes === 0 || length === 0) return null;
  const share = Math.min(1, signals.pastedChars / length);
  const percent = Math.round(share * 100);
  const label = `${signals.pastes} collage${signals.pastes > 1 ? 's' : ''} (${signals.pastedChars} caractères, ${percent} % de la réponse)`;
  if (share >= 0.6) return { key: 'paste', weight: WEIGHTS.pasteMajor, label: `${label} : réponse rédigée ailleurs` };
  if (share >= 0.2) return { key: 'paste', weight: WEIGHTS.pasteMinor, label };
  return { key: 'paste', weight: WEIGHTS.pasteTrace, label };
};

const tabRule: Rule<TypingContext> = ({ signals }) => {
  if (signals.tabSwitches <= 0) return null;
  const n = signals.tabSwitches;
  return {
    key: 'tab-switch',
    weight: Math.min(n * WEIGHTS.tabSwitch, WEIGHTS.tabSwitchCap),
    label: `${n} départ${n > 1 ? 's' : ''} vers un autre onglet pendant la réponse`,
  };
};

const speedRule: Rule<TypingContext> = ({ signals, typedChars, activeMs }) => {
  if (typedChars < 20 || activeMs <= 0 || signals.keystrokes === 0) return null;
  const cps = typedChars / (activeMs / 1000);
  if (cps > 15) return { key: 'speed', weight: WEIGHTS.superhumanSpeed, label: `vitesse de frappe surhumaine (${round1(cps)} caractères par seconde)` };
  if (cps < 6) return { key: 'speed', weight: WEIGHTS.humanSpeed, label: `rythme de frappe humain (${round1(cps)} caractères par seconde)` };
  return null;
};

const keystrokeRule: Rule<TypingContext> = ({ signals, typedChars }) => {
  if (typedChars < 20 || signals.keystrokes === 0 || signals.keystrokes >= typedChars * 0.5) return null;
  return { key: 'keystrokes', weight: WEIGHTS.missingKeystrokes, label: `${typedChars} caractères saisis pour seulement ${signals.keystrokes} frappes` };
};

const correctionRule: Rule<TypingContext> = ({ signals, typedChars }) => {
  if (signals.keystrokes < 20) return null;
  const ratio = signals.backspaces / signals.keystrokes;
  if (ratio >= 0.03) return { key: 'corrections', weight: WEIGHTS.corrections, label: `${signals.backspaces} retours arrière : ça hésite, ça se corrige` };
  if (signals.backspaces === 0 && typedChars >= 80) return { key: 'corrections', weight: WEIGHTS.noCorrections, label: `aucune correction sur ${typedChars} caractères tapés` };
  return null;
};

const startRule: Rule<TypingContext> = ({ signals, typedChars }) => {
  if (typedChars < 20 || signals.keystrokes === 0 || signals.msToFirstKey >= 700) return null;
  return { key: 'instant-start', weight: WEIGHTS.instantStart, label: `première touche après ${signals.msToFirstKey} ms, sans prendre le temps de lire` };
};

const pauseRule: Rule<TypingContext> = ({ signals }) => {
  const cv = signals.pauseCv;
  if (cv === undefined || signals.keystrokes < 20) return null;
  if (cv < 0.3) return { key: 'pauses', weight: WEIGHTS.metronomicTyping, label: 'frappe métronomique, pauses parfaitement régulières' };
  if (cv > 0.8) return { key: 'pauses', weight: WEIGHTS.irregularTyping, label: 'pauses irrégulières entre les touches, comme quelqu’un qui réfléchit' };
  return null;
};

export const TYPING_RULES: readonly Rule<TypingContext>[] = [
  noTypingRule,
  pasteRule,
  tabRule,
  speedRule,
  keystrokeRule,
  correctionRule,
  startRule,
  pauseRule,
];

/** Avec une dictée ou un clavier virtuel, du texte sans frappe est normal : ces indices-là ne comptent plus. */
const IRRELEVANT_WITH_ASSISTIVE = new Set(['no-typing', 'keystrokes']);

/** Indices comportementaux d'une réponse ; atténués si une aide technique est déclarée. */
export function extractTypingEvidence(signals: TypingSignals, answer: string, turn: number): Evidence[] {
  const length = answer.trim().length;
  const ctx: TypingContext = {
    signals,
    length,
    typedChars: Math.max(0, length - signals.pastedChars),
    activeMs: signals.msTotal - signals.msToFirstKey,
  };
  const factor = signals.assistiveTech ? ASSISTIVE_FACTOR : 1;
  const suffix = signals.assistiveTech ? ' (atténué : aide technique déclarée)' : '';
  const hits = applyRules(TYPING_RULES, ctx).filter((hit) => !(signals.assistiveTech && IRRELEVANT_WITH_ASSISTIVE.has(hit.key)));
  return hits.map((hit) =>
    toEvidence({ ...hit, weight: round2(hit.weight * factor), label: `${hit.label}${suffix}` }, turn),
  );
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
