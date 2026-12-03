/** Codes secrets du Casino du Temps : le code Konami et le « 777 », tapés n'importe où sur le site. */

export type SecretCode = 'konami' | 'triple-sept';

export const SECRET_SEQUENCES: Readonly<Record<SecretCode, readonly string[]>> = {
  konami: ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'],
  'triple-sept': ['7', '7', '7'],
};

/** Jetons offerts, une seule fois par visiteur et par code. */
export const SECRET_BONUS: Readonly<Record<SecretCode, number>> = { konami: 10, 'triple-sept': 7 };

const BUFFER_SIZE = Math.max(...Object.values(SECRET_SEQUENCES).map((s) => s.length));

const IGNORED_KEYS: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'Tab', 'CapsLock']);
const SEVEN_CODES: ReadonlySet<string> = new Set(['Digit7', 'Numpad7']);

/**
 * Touche utile pour les codes secrets, quelle que soit la disposition du clavier (en AZERTY, la touche 7
 * sans Maj donne « è ») ; undefined pour une touche maintenue, un modificateur ou un raccourci Ctrl/Alt/Meta.
 */
export function keyOf(
  event: Pick<KeyboardEvent, 'key' | 'code' | 'repeat' | 'ctrlKey' | 'altKey' | 'metaKey'>,
): string | undefined {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || IGNORED_KEYS.has(event.key)) {
    return undefined;
  }
  return SEVEN_CODES.has(event.code) ? '7' : event.key.toLowerCase();
}

export function pushKey(buffer: readonly string[], key: string): string[] {
  return [...buffer, key.toLowerCase()].slice(-BUFFER_SIZE);
}

function endsWith(buffer: readonly string[], sequence: readonly string[]): boolean {
  const tail = buffer.slice(-sequence.length);
  return tail.length === sequence.length && tail.every((key, i) => key === sequence[i]);
}

export function detectSecret(buffer: readonly string[]): SecretCode | undefined {
  return (Object.keys(SECRET_SEQUENCES) as SecretCode[]).find((code) => endsWith(buffer, SECRET_SEQUENCES[code]));
}

/** On ne détourne jamais la frappe dans un champ de saisie. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export const CONSOLE_ART = String.raw`
   ___________________________
  |  CASINO DU TEMPS  2006→2046 |
  |   (◉)     (◉)     (◉)      |
  |    777  ·  JACKPOT  ·  777 |
  |___________________________|
  Faites vos jeux : ↑ ↑ ↓ ↓ ← → ← → B A
  Ici, les jetons se gagnent en apprenant. Rien ne s'achète.
`;
