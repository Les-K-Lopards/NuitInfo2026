/** Contrastes WCAG 2.2 : calcul et vérification des couples de tokens de couleur. */

export type ColorTokens = Readonly<Record<string, string>>;

export interface ContrastPair {
  foreground: string;
  background: string;
  /** 4.5 pour du texte, 3 pour un composant d'interface (bordure, anneau de focus). */
  minimum: 4.5 | 3;
}

export const AA_TEXT = 4.5;
export const AA_NON_TEXT = 3;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function channel(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Luminance relative d'une couleur `#rrggbb`. */
export function relativeLuminance(hex: string): number {
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Couleur invalide : ${hex} (format attendu #rrggbb)`);
  }
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

/** Rapport de contraste entre deux couleurs, de 1 à 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const TEXT_COLORS = [
  'text',
  'text-muted',
  'accent',
  'link',
  'focus',
  'archive',
  'future',
  'success',
  'danger',
  'warning',
];
const BACKGROUNDS = ['bg', 'surface', 'surface-raised'];

/** Couples que l'interface utilise réellement : tout nouveau couple doit être ajouté ici. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...BACKGROUNDS.flatMap((background) =>
    TEXT_COLORS.map((foreground) => ({ foreground, background, minimum: AA_TEXT }) as const),
  ),
  { foreground: 'text-on-accent', background: 'accent', minimum: AA_TEXT },
  { foreground: 'text-on-accent', background: 'accent-hover', minimum: AA_TEXT },
  { foreground: 'border', background: 'bg', minimum: AA_NON_TEXT },
  { foreground: 'border', background: 'surface', minimum: AA_NON_TEXT },
  { foreground: 'border', background: 'surface-raised', minimum: AA_NON_TEXT },
];

export interface ContrastFailure extends ContrastPair {
  ratio: number;
}

/** Renvoie les couples qui n'atteignent pas leur minimum (liste vide = thème conforme AA). */
export function auditContrast(
  tokens: ColorTokens,
  pairs: readonly ContrastPair[] = CONTRAST_PAIRS,
): ContrastFailure[] {
  return pairs
    .map((pair) => {
      const foreground = tokens[pair.foreground];
      const background = tokens[pair.background];
      if (foreground === undefined || background === undefined) {
        throw new Error(`Token manquant : ${pair.foreground} sur ${pair.background}`);
      }
      return { ...pair, ratio: contrastRatio(foreground, background) };
    })
    .filter((result) => result.ratio < result.minimum);
}

/** Retire les commentaires CSS (parcours linéaire, sans expression régulière). */
export function stripCssComments(css: string): string {
  let result = '';
  let cursor = 0;
  while (cursor < css.length) {
    const start = css.indexOf('/*', cursor);
    if (start === -1) {
      return result + css.slice(cursor);
    }
    result += css.slice(cursor, start);
    const end = css.indexOf('*/', start + 2);
    cursor = end === -1 ? css.length : end + 2;
  }
  return result;
}

/**
 * Lit les couleurs hexadécimales `--color-*` (ou d'un autre préfixe, `--room-` par exemple)
 * de chaque bloc d'une feuille de tokens. Clé = sélecteur du bloc, valeur = nom sans le préfixe.
 */
export function parseColorTokens(
  css: string,
  prefix = '--color-',
): Map<string, Record<string, string>> {
  const themes = new Map<string, Record<string, string>>();
  for (const block of stripCssComments(css).split('}')) {
    const open = block.indexOf('{');
    if (open === -1) {
      continue;
    }
    const colors: Record<string, string> = {};
    for (const declaration of block.slice(open + 1).split(';')) {
      const [name = '', value = ''] = declaration.split(':').map((part) => part.trim());
      if (name.startsWith(prefix) && HEX_COLOR.test(value)) {
        colors[name.slice(prefix.length)] = value;
      }
    }
    if (Object.keys(colors).length > 0) {
      themes.set(block.slice(0, open).trim(), colors);
    }
  }
  return themes;
}
