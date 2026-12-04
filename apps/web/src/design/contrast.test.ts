import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AA_TEXT,
  auditContrast,
  contrastRatio,
  parseColorTokens,
  relativeLuminance,
  stripCssComments,
} from './contrast';

/** Lu sur le disque : Vitest remplace les imports CSS par une chaîne vide. */
const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');
const BASE = ':root';
const HIGH_CONTRAST = ":root[data-contrast='high']";

function theme(selector: string): Record<string, string> {
  const themes = parseColorTokens(tokensCss);
  return { ...themes.get(BASE), ...themes.get(selector) };
}

describe('contrastRatio', () => {
  it.each([
    ['#000000', '#ffffff', 21],
    ['#ffffff', '#ffffff', 1],
    ['#777777', '#ffffff', 4.48],
  ])('%s sur %s ≈ %f', (a, b, expected) => {
    expect(contrastRatio(a, b)).toBeCloseTo(expected, 1);
    expect(contrastRatio(b, a)).toBeCloseTo(expected, 1);
  });

  it('refuse une couleur mal formée', () => {
    expect(() => relativeLuminance('red')).toThrow('Couleur invalide');
  });
});

describe('stripCssComments', () => {
  it.each([
    ['a /* b */ c /* d */', 'a  c '],
    ['a /* jamais fermé', 'a '],
    ['sans commentaire', 'sans commentaire'],
  ])('%s', (css, expected) => {
    expect(stripCssComments(css)).toBe(expected);
  });
});

describe('parseColorTokens', () => {
  it('lit chaque bloc et ignore les valeurs non hexadécimales', () => {
    const themes =
      parseColorTokens(`/* c */ .a { /* d : e */ --color-x: #112233; --color-y: rgb(0 0 0); --space: #000000; }
      .b { color: red; }`);
    expect([...themes.entries()]).toEqual([['.a', { x: '#112233' }]]);
  });

  it('lit un autre préfixe', () => {
    const themes = parseColorTokens('.a { --room-x: #112233; --color-y: #445566; }', '--room-');
    expect(themes.get('.a')).toEqual({ x: '#112233' });
  });
});

describe('auditContrast', () => {
  it('signale un couple insuffisant', () => {
    const failures = auditContrast({ a: '#777777', b: '#ffffff' }, [
      { foreground: 'a', background: 'b', minimum: AA_TEXT },
    ]);
    expect(failures).toHaveLength(1);
  });

  it('refuse un token absent', () => {
    expect(() => auditContrast({})).toThrow('Token manquant');
  });
});

describe('tokens.css respecte WCAG AA', () => {
  it.each([
    ['nuit (défaut)', BASE],
    ['contraste élevé', HIGH_CONTRAST],
  ])('thème %s', (_name, selector) => {
    expect(auditContrast(theme(selector))).toEqual([]);
  });

  it.each(Object.entries(parseColorTokens(tokensCss, '--room-').get(BASE) ?? {}))(
    'la salle %s porte du texte blanc en AA',
    (_room, color) => {
      expect(contrastRatio(theme(BASE)['text-on-accent'] ?? '', color)).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
    },
  );

  it('le contraste élevé atteint AAA (7:1) pour le texte principal', () => {
    const colors = theme(HIGH_CONTRAST);
    expect(contrastRatio(colors.text ?? '', colors.bg ?? '')).toBeGreaterThanOrEqual(7);
  });
});
