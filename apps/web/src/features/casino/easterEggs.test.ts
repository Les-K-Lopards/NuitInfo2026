import { describe, expect, it } from 'vitest';
import { CONSOLE_ART, detectSecret, isTypingTarget, keyOf, pushKey, SECRET_SEQUENCES } from './easterEggs';

const typeKeys = (keys: readonly string[]) => keys.reduce<string[]>((buffer, key) => pushKey(buffer, key), []);

describe('codes secrets', () => {
  it.each([
    ['konami', ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'B', 'a']],
    ['triple-sept', ['x', '7', '7', '7']],
  ])('reconnaît le code %s, majuscules comprises', (code, keys) => {
    expect(detectSecret(typeKeys(keys))).toBe(code);
  });

  it.each([[['7', '7']], [['7', '8', '7', '7', '1']], [[]]])('ne déclenche rien sur %j', (keys) => {
    expect(detectSecret(typeKeys(keys))).toBeUndefined();
  });

  const key = (overrides: Partial<KeyboardEvent>) => ({
    key: 'a',
    code: 'KeyA',
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...overrides,
  });

  it.each([
    ['AZERTY sans Maj', key({ key: 'è', code: 'Digit7' }), '7'],
    ['pavé numérique', key({ key: '7', code: 'Numpad7' }), '7'],
    ['flèche', key({ key: 'ArrowUp', code: 'ArrowUp' }), 'arrowup'],
    ['Maj seule', key({ key: 'Shift', code: 'ShiftLeft' }), undefined],
    ['Tab', key({ key: 'Tab', code: 'Tab' }), undefined],
    ['touche maintenue', key({ repeat: true }), undefined],
    ['raccourci Ctrl', key({ ctrlKey: true }), undefined],
    ['raccourci Alt', key({ altKey: true }), undefined],
    ['raccourci Meta', key({ metaKey: true }), undefined],
  ])('keyOf : %s', (_label, event, expected) => {
    expect(keyOf(event)).toBe(expected);
  });

  it('ne garde que les dernières touches utiles', () => {
    const buffer = typeKeys(Array.from({ length: 40 }, () => 'z'));
    expect(buffer).toHaveLength(SECRET_SEQUENCES.konami.length);
  });

  it('ne détourne jamais la saisie dans un champ', () => {
    const editable = document.createElement('div');
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    expect(isTypingTarget(document.createElement('input'))).toBe(true);
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  it('signe la console aux couleurs du casino, sans argent', () => {
    expect(CONSOLE_ART).toContain('CASINO DU TEMPS');
    expect(CONSOLE_ART).not.toMatch(/[$€]/);
  });
});
