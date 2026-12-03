import { LITHA_THEME, type CoffeeDrink, type CoffeeLoaderOptions } from '@k-lopards/litha-coffee-loader';

/** Réglages du bac à sable de la page Café Litha. */
export interface SandboxConfig {
  drink: CoffeeDrink;
  indeterminate: boolean;
  progress: number;
  title: string;
  message: string;
  primary: string;
  coffee: string;
  surface: string;
  reducedMotion: boolean;
  dismissible: boolean;
  sound: boolean;
}

export const PACKAGE_NAME = '@k-lopards/litha-coffee-loader';

export const DRINK_LABELS: Readonly<Record<CoffeeDrink, string>> = {
  espresso: 'Espresso',
  lungo: 'Allongé',
  cappuccino: 'Cappuccino',
  latte: 'Latte',
};

export const DEFAULT_SANDBOX: Readonly<SandboxConfig> = {
  drink: 'espresso',
  indeterminate: false,
  progress: 60,
  title: 'Votre café se prépare',
  message: '',
  primary: LITHA_THEME.primary,
  coffee: LITHA_THEME.coffee,
  surface: LITHA_THEME.surface,
  reducedMotion: false,
  dismissible: true,
  sound: false,
};

type ThemeKey = 'primary' | 'coffee' | 'surface';
const THEME_KEYS: readonly ThemeKey[] = ['primary', 'coffee', 'surface'];

/** Couleurs modifiées par rapport au thème Litha. */
function changedTheme(config: SandboxConfig): Partial<Record<ThemeKey, string>> {
  const theme: Partial<Record<ThemeKey, string>> = {};
  for (const key of THEME_KEYS) {
    if (config[key].toLowerCase() !== LITHA_THEME[key].toLowerCase()) {
      theme[key] = config[key];
    }
  }
  return theme;
}

/** Options `CoffeeLoader` équivalentes aux réglages. */
export function toLoaderOptions(config: SandboxConfig): CoffeeLoaderOptions {
  const message = config.message.trim();
  return {
    drink: config.drink,
    dismissible: config.dismissible,
    sound: config.sound,
    messages: {
      title: config.title.trim() || DEFAULT_SANDBOX.title,
      ...(message === '' ? {} : { steps: [message] }),
    },
    theme: { primary: config.primary, coffee: config.coffee, surface: config.surface },
    // Non coché : la préférence du musée (ou du système) s'applique.
    ...(config.reducedMotion ? { reducedMotion: 'always' as const } : {}),
  };
}

function quote(value: string): string {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

/** Code JavaScript prêt à copier qui reproduit les réglages. */
export function buildSnippet(config: SandboxConfig): string {
  const options: string[] = [];
  if (config.drink !== DEFAULT_SANDBOX.drink) {
    options.push(`  drink: ${quote(config.drink)},`);
  }
  if (config.dismissible) {
    options.push('  dismissible: true,');
  }
  if (config.reducedMotion) {
    options.push("  reducedMotion: 'always',");
  }
  if (config.sound) {
    options.push('  sound: true,');
  }
  const title = config.title.trim();
  if (title !== '' && title !== DEFAULT_SANDBOX.title) {
    options.push(`  messages: { title: ${quote(title)} },`);
  }
  const theme = Object.entries(changedTheme(config)).map(([key, value]) => `${key}: ${quote(value)}`);
  if (theme.length > 0) {
    options.push(`  theme: { ${theme.join(', ')} },`);
  }
  const argument = options.length > 0 ? `{\n${options.join('\n')}\n}` : '';
  const lines = [
    `import { CoffeeLoader } from '${PACKAGE_NAME}';`,
    '',
    `const loader = new CoffeeLoader(${argument});`,
    'loader.open();',
  ];
  if (config.message.trim() !== '') {
    lines.push(`loader.setMessage(${quote(config.message.trim())});`);
  }
  lines.push(
    config.indeterminate ? '// mode indéterminé : aucune progression' : `loader.setProgress(${config.progress});`,
    'await loader.complete(); // « Votre café est prêt ! » puis fermeture',
  );
  return lines.join('\n');
}
