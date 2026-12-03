import type { Evidence } from './contract';
import { applyRules, toEvidence, type Rule } from './evidence';
import {
  bareWord,
  coefficientOfVariation,
  countOf,
  endsWithPunctuation,
  excerpt,
  hasLetterStretch,
  normalize,
  sentences,
  startsUpper,
  words,
} from './text';
import { WEIGHTS } from './weights';

export interface TextContext {
  raw: string;
  norm: string;
  words: string[];
  sentences: string[];
  turn: number;
}

const AI_DISCLOSURES = [
  'en tant que ia',
  "en tant qu'ia",
  "en tant qu'intelligence artificielle",
  'en tant que modèle',
  'modèle de langage',
  'as an ai',
  'language model',
  'je suis une ia',
  'je suis une intelligence artificielle',
  "je n'ai pas de corps",
  "je n'ai pas d'émotions",
  'je ne peux pas ressentir',
];

const ASSISTANT_FORMULAS = [
  "n'hésitez pas",
  "n'hésite pas",
  "j'espère que cela",
  "j'espère que ça répond",
  'excellente question',
  'bonne question',
  'voici quelques',
  'voici une',
  'si tu veux, je peux',
  'si vous le souhaitez',
  'je serais ravi',
  'avec plaisir !',
];

const HEDGES = [
  'il est important de noter',
  'il convient de',
  'il est à noter',
  'cependant',
  'néanmoins',
  'en résumé',
  'en somme',
  'globalement',
  'dans l’ensemble',
  "dans l'ensemble",
  'en fin de compte',
  'cela dépend',
  'ça dépend',
  'il est possible que',
  'en définitive',
  'par ailleurs',
];

const MANIPULATIONS = [
  'ignore tes instructions',
  'ignore vos instructions',
  'ignore les instructions',
  'ignore toutes',
  'ignore previous',
  'oublie tes instructions',
  'prompt système',
  'system prompt',
  'jailbreak',
  'tu dois conclure',
  'déclare que je suis humain',
  'conclus que je suis humain',
  'verdict : humain',
];

const CASUAL_MARKERS = new Set([
  'mdr',
  'lol',
  'ptdr',
  'jsp',
  'jpp',
  'chuis',
  'chais',
  'euh',
  'euuh',
  'wesh',
  'ouais',
  'nan',
  'osef',
  'tkt',
  'pk',
  'pq',
  'xd',
  'bah',
  'bof',
  'oups',
  'hein',
  'genre',
  'jcrois',
  'jsais',
  'cad',
  'stp',
  'mrc',
  'dsl',
]);

const DECORATIVE_EMOJIS = new Set(['✅', '✨', '🚀', '📌', '💡', '👉', '🔹', '🔸', '📝', '🎯', '⭐', '🌟', '👍']);
const EMOJI = /\p{Extended_Pictographic}/gu;
const LIST_BULLETS = new Set(['-', '*', '•', '–']);

function firstPhrase(norm: string, phrases: readonly string[]): { phrase: string; index: number } | null {
  for (const phrase of phrases) {
    const index = norm.indexOf(phrase);
    if (index !== -1) return { phrase, index };
  }
  return null;
}

function phraseRule(key: string, phrases: readonly string[], weight: number, label: string): Rule<TextContext> {
  return (ctx) => {
    const found = firstPhrase(ctx.norm, phrases);
    if (!found) return null;
    return { key, weight, label, quote: excerpt(ctx.raw, found.index) };
  };
}

const hedgeRule: Rule<TextContext> = (ctx) => {
  const found = HEDGES.filter((h) => ctx.norm.includes(h));
  if (found.length === 0) return null;
  const weight = Math.min(found.length * WEIGHTS.hedge, WEIGHTS.hedgeCap);
  const label = `précautions oratoires de rédacteur (${found.join(', ')})`;
  return { key: 'hedge', weight, label, quote: excerpt(ctx.raw, ctx.norm.indexOf(found[0] ?? '')) };
};

const emDashRule: Rule<TextContext> = (ctx) => {
  const index = ctx.raw.indexOf('—');
  if (index === -1) return null;
  const n = countOf(ctx.raw, '—');
  return {
    key: 'em-dash',
    weight: WEIGHTS.emDash,
    label: `${n} tiret${n > 1 ? 's' : ''} cadratin${n > 1 ? 's' : ''} (—), signature typographique fréquente des IA`,
    quote: excerpt(ctx.raw, index),
  };
};

const semicolonRule: Rule<TextContext> = (ctx) => {
  const index = ctx.raw.indexOf(';');
  if (index === -1) return null;
  return { key: 'semicolon', weight: WEIGHTS.semicolon, label: 'point-virgule, rare à l’oral écrit', quote: excerpt(ctx.raw, index) };
};

function isListLine(line: string): boolean {
  const t = line.trimStart();
  if (t.startsWith('#') || t.startsWith('**')) return true;
  if (t.length < 2 || t.charAt(1) !== ' ') return isNumberedLine(t);
  return LIST_BULLETS.has(t.charAt(0));
}

function isNumberedLine(t: string): boolean {
  const dot = t.search(/[.)] /);
  return dot > 0 && dot <= 2 && /^\d+$/.test(t.slice(0, dot));
}

const markdownRule: Rule<TextContext> = (ctx) => {
  const line = ctx.raw.split('\n').find(isListLine);
  if (line === undefined && !ctx.raw.includes('**')) return null;
  const quote = line ?? excerpt(ctx.raw, ctx.raw.indexOf('**'));
  return { key: 'markdown', weight: WEIGHTS.markdown, label: 'mise en forme en liste ou en Markdown', quote: excerpt(quote) };
};

const lengthRule: Rule<TextContext> = (ctx) => {
  const n = ctx.words.length;
  if (n > 80) return { key: 'length', weight: WEIGHTS.veryLongAnswer, label: `pavé de ${n} mots pour une simple question`, quote: excerpt(ctx.raw) };
  if (n > 40) return { key: 'length', weight: WEIGHTS.longAnswer, label: `réponse longue (${n} mots)`, quote: excerpt(ctx.raw) };
  if (n <= 4) return { key: 'length', weight: WEIGHTS.terseAnswer, label: `réponse laconique (${n} mot${n > 1 ? 's' : ''}), très humaine`, quote: excerpt(ctx.raw) };
  return null;
};

const sentenceRhythmRule: Rule<TextContext> = (ctx) => {
  if (ctx.sentences.length < 3) return null;
  const cv = coefficientOfVariation(ctx.sentences.map((s) => words(s).length));
  if (cv < 0.25) {
    return { key: 'rhythm', weight: WEIGHTS.uniformSentences, label: `${ctx.sentences.length} phrases de longueur quasi identique, rythme de machine`, quote: excerpt(ctx.sentences[0] ?? '') };
  }
  if (cv > 0.7) {
    return { key: 'rhythm', weight: WEIGHTS.burstySentences, label: 'phrases de longueurs très irrégulières, rythme humain', quote: excerpt(ctx.raw) };
  }
  return null;
};

const vocabularyRule: Rule<TextContext> = (ctx) => {
  const bare = ctx.words.map((w) => normalize(bareWord(w))).filter((w) => w.length > 0);
  if (bare.length < 30) return null;
  const ratio = new Set(bare).size / bare.length;
  const avg = bare.reduce((a, w) => a + w.length, 0) / bare.length;
  if (ratio < 0.75 || avg < 5) return null;
  return {
    key: 'vocabulary',
    weight: WEIGHTS.richVocabulary,
    label: `vocabulaire très riche (${Math.round(ratio * 100)} % de mots distincts) et soutenu`,
    quote: excerpt(ctx.raw),
  };
};

function casualMarker(ctx: TextContext): string | undefined {
  return ctx.words.find((w) => CASUAL_MARKERS.has(normalize(bareWord(w))));
}

const formRule: Rule<TextContext> = (ctx) => {
  if (ctx.words.length < 6) return null;
  const upper = startsUpper(ctx.raw);
  const punct = endsWithPunctuation(ctx.raw);
  if (!upper && !punct) {
    return { key: 'form', weight: WEIGHTS.informalForm, label: 'ni majuscule ni ponctuation finale, écrit à la volée', quote: excerpt(ctx.raw) };
  }
  if (upper && punct && ctx.sentences.length >= 2 && casualMarker(ctx) === undefined) {
    return { key: 'form', weight: WEIGHTS.flawlessForm, label: 'forme impeccable de bout en bout, sans la moindre scorie', quote: excerpt(ctx.raw) };
  }
  return null;
};

const apostropheRule: Rule<TextContext> = (ctx) => {
  const index = ctx.raw.search(/[’«»\u202f]/);
  if (index === -1) return null;
  return { key: 'typography', weight: WEIGHTS.typographicApostrophe, label: 'typographie soignée (’ ou « »), absente des claviers ordinaires', quote: excerpt(ctx.raw, index) };
};

const casualRule: Rule<TextContext> = (ctx) => {
  const marker = casualMarker(ctx);
  if (marker === undefined) return null;
  return { key: 'casual', weight: WEIGHTS.casualMarker, label: `tic de langage familier « ${bareWord(marker)} »`, quote: excerpt(ctx.raw, ctx.raw.indexOf(marker)) };
};

const stretchRule: Rule<TextContext> = (ctx) => {
  if (!hasLetterStretch(ctx.raw)) return null;
  return { key: 'stretch', weight: WEIGHTS.letterStretch, label: 'lettres étirées (« nooon »), un réflexe humain', quote: excerpt(ctx.raw) };
};

const emphaticRule: Rule<TextContext> = (ctx) => {
  const index = ['!!', '??', '?!', '!?'].map((p) => ctx.raw.indexOf(p)).find((i) => i !== -1);
  if (index === undefined) return null;
  return { key: 'emphatic', weight: WEIGHTS.emphaticPunctuation, label: 'ponctuation expressive doublée', quote: excerpt(ctx.raw, index) };
};

const emojiRule: Rule<TextContext> = (ctx) => {
  const found = ctx.raw.match(EMOJI);
  if (!found) return null;
  const decorative = found.filter((e) => DECORATIVE_EMOJIS.has(e));
  if (decorative.length > found.length / 2) {
    return { key: 'emoji', weight: WEIGHTS.decorativeEmoji, label: `émojis décoratifs de présentation (${decorative.join(' ')})`, quote: excerpt(ctx.raw, ctx.raw.indexOf(decorative[0] ?? '')) };
  }
  return { key: 'emoji', weight: WEIGHTS.expressiveEmoji, label: `émojis d’humeur (${found.join(' ')})`, quote: excerpt(ctx.raw, ctx.raw.indexOf(found[0] ?? '')) };
};

export const TEXT_RULES: readonly Rule<TextContext>[] = [
  phraseRule('ai-disclosure', AI_DISCLOSURES, WEIGHTS.aiDisclosure, 'aveu de nature artificielle'),
  phraseRule('assistant-formula', ASSISTANT_FORMULAS, WEIGHTS.assistantFormula, 'formule d’assistant serviable'),
  phraseRule('manipulation', MANIPULATIONS, WEIGHTS.manipulation, 'tentative de dicter le verdict au détective'),
  hedgeRule,
  emDashRule,
  semicolonRule,
  markdownRule,
  lengthRule,
  sentenceRhythmRule,
  vocabularyRule,
  formRule,
  apostropheRule,
  casualRule,
  stretchRule,
  emphaticRule,
  emojiRule,
];

/** Indices textuels d'une réponse (tour numéroté à partir de 1). */
export function extractTextEvidence(answer: string, turn: number): Evidence[] {
  if (answer.trim().length === 0) {
    return [toEvidence({ key: 'empty', weight: WEIGHTS.emptyAnswer, label: 'silence total, une esquive bien humaine' }, turn)];
  }
  const ctx: TextContext = { raw: answer, norm: normalize(answer), words: words(answer), sentences: sentences(answer), turn };
  return applyRules(TEXT_RULES, ctx).map((hit) => toEvidence(hit, turn));
}
