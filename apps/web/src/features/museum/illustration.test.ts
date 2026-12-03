import { describe, expect, it } from 'vitest';
import {
  buildIllustration,
  hashString,
  ILLUSTRATION_HEIGHT,
  ILLUSTRATION_WIDTH,
  MOTIF_FAMILIES,
  motifFamily,
  sinePath,
} from './illustration';

describe('hashString', () => {
  it('est stable et distingue des chaînes proches', () => {
    expect(hashString('crispr')).toBe(hashString('crispr'));
    expect(hashString('crispr')).not.toBe(hashString('crispR'));
    expect(hashString('')).toBe(0x811c9dc5);
  });
});

describe('motifFamily', () => {
  it.each([
    ['orbit', 'orbit'],
    ['  Helix ', 'helix'],
    ['wave-ocean', 'wave'],
  ])('%s → %s', (motif, family) => {
    expect(motifFamily(motif)).toBe(family);
  });

  it('associe un motif inconnu à une famille stable', () => {
    const family = motifFamily('licorne-quantique');
    expect(MOTIF_FAMILIES).toContain(family);
    expect(motifFamily('licorne-quantique')).toBe(family);
  });
});

describe('sinePath', () => {
  it('trace une ligne plate sans amplitude', () => {
    expect(sinePath(50, 0, 100, 0, 2)).toBe(
      `M 0 50 L ${ILLUSTRATION_WIDTH / 2} 50 L ${ILLUSTRATION_WIDTH} 50`,
    );
  });
});

describe('buildIllustration', () => {
  it.each(MOTIF_FAMILIES)(
    'famille %s : déterministe, ids uniques, formes dans le cadre',
    (family) => {
      const first = buildIllustration('oeuvre-1', family);
      expect(buildIllustration('oeuvre-1', family)).toEqual(first);
      expect(first.family).toBe(family);
      expect(first.shapes.length).toBeGreaterThan(3);
      const ids = first.shapes.map((shape) => shape.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const shape of first.shapes) {
        expect(shape.tone).toBeGreaterThanOrEqual(0);
        expect(shape.tone).toBeLessThanOrEqual(3);
        expect(shape.opacity).toBeGreaterThan(0);
        if (shape.kind === 'circle') {
          expect(shape.cx).toBeGreaterThan(-ILLUSTRATION_WIDTH);
          expect(shape.cy).toBeLessThan(ILLUSTRATION_HEIGHT * 2);
        } else {
          expect(shape.d.startsWith('M ')).toBe(true);
        }
      }
    },
  );

  it('change d’image avec l’œuvre', () => {
    expect(buildIllustration('a', 'orbit')).not.toEqual(buildIllustration('b', 'orbit'));
  });
});
