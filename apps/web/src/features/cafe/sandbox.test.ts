import { LITHA_THEME } from '@k-lopards/litha-coffee-loader';
import { describe, expect, it } from 'vitest';
import { buildSnippet, DEFAULT_SANDBOX, toLoaderOptions, type SandboxConfig } from './sandbox';

function config(changes: Partial<SandboxConfig> = {}): SandboxConfig {
  return { ...DEFAULT_SANDBOX, ...changes };
}

describe('toLoaderOptions', () => {
  it('traduit les réglages par défaut', () => {
    expect(toLoaderOptions(config())).toEqual({
      drink: 'espresso',
      dismissible: true,
      sound: false,
      messages: { title: 'Votre café se prépare' },
      theme: { primary: LITHA_THEME.primary, coffee: LITHA_THEME.coffee, surface: LITHA_THEME.surface },
    });
  });

  it('ajoute le message, le mouvement réduit et retombe sur le titre par défaut', () => {
    const options = toLoaderOptions(config({ title: '  ', message: ' Patience ', reducedMotion: true }));
    expect(options.messages).toEqual({ title: 'Votre café se prépare', steps: ['Patience'] });
    expect(options.reducedMotion).toBe('always');
  });
});

describe('buildSnippet', () => {
  it('produit un code minimal pour la configuration de base', () => {
    expect(buildSnippet(config({ dismissible: false }))).toBe(
      [
        "import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';",
        '',
        'const loader = new CoffeeLoader();',
        'loader.open();',
        'loader.setProgress(60);',
        'await loader.complete(); // « Votre café est prêt ! » puis fermeture',
      ].join('\n'),
    );
  });

  it('reprend chaque réglage modifié et échappe les apostrophes', () => {
    const snippet = buildSnippet(
      config({
        drink: 'latte',
        reducedMotion: true,
        sound: true,
        title: "L'aile de l'espace",
        message: 'Mise en orbite…',
        primary: '#123456',
        indeterminate: true,
      }),
    );
    expect(snippet).toContain("  drink: 'latte',");
    expect(snippet).toContain('  dismissible: true,');
    expect(snippet).toContain("  reducedMotion: 'always',");
    expect(snippet).toContain('  sound: true,');
    expect(snippet).toContain("  messages: { title: 'L\\'aile de l\\'espace' },");
    expect(snippet).toContain("  theme: { primary: '#123456' },");
    expect(snippet).toContain("loader.setMessage('Mise en orbite…');");
    expect(snippet).toContain('// mode indéterminé : aucune progression');
    expect(snippet).not.toContain('setProgress');
  });
});
