import { describe, expect, it } from 'vitest';
import { moderateByRules, normalize } from './moderation';

describe('normalize', () => {
  it('retire les accents et met en minuscules', () => {
    expect(normalize('Été ÉLAN Ça')).toBe('ete elan ca');
  });
});

describe('moderateByRules', () => {
  it.each([
    'En 2031, ma grand-mère a planté le premier potager sur le toit de notre immeuble.',
    'De 2026 à 2046, vingt ans de progrès : merci aux 3 équipes !',
    'Le 06/12/2026, on a vu 3 < 5 et 6 > 2 au tableau.',
    'Concert génial, contrebasse et conception collective.',
  ])('accepte un souvenir sain : %s', (text) => {
    expect(moderateByRules('Un beau souvenir', text, 'Lou')).toEqual({ ok: true });
  });

  it.each([
    ['<script>alert(1)</script>', 'balises'],
    ['Visitez https://exemple.test pour gagner', 'liens'],
    ['Allez sur www.exemple pour voir', 'liens'],
    ['Mon site exemple.com est top', 'liens'],
    ['Écrivez-moi à lou@exemple', 'e-mail'],
    ['Appelez le 06 12 34 56 78 !', 'téléphone'],
    ['Super !!!!!!!!!!', 'spam'],
    ['Quel ENCULÉ ce robot', 'injurieux'],
  ])('rejette %j (%s)', (text, expected) => {
    const verdict = moderateByRules('Titre', text, 'Lou');
    expect(verdict.ok).toBe(false);
    expect(verdict.ok ? '' : verdict.reason).toContain(expected);
  });

  it('contrôle aussi le titre et le pseudo', () => {
    expect(moderateByRules('Titre', 'Un souvenir tout à fait correct.', 'connard').ok).toBe(false);
  });
});
