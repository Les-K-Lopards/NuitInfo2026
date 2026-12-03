import type { CoffeeLoaderMessages, CoffeeLoaderTheme } from './types';

/**
 * Couleurs relevées sur le site officiel de Litha Espresso (litha-espresso.fr) :
 * vert #165C2E, noir #000A0A, sauge #9BC9AD, jaune #F2EE72, brun #7D451D, crème #FEF6EC.
 */
export const LITHA_THEME: Readonly<CoffeeLoaderTheme> = Object.freeze({
  primary: '#165c2e',
  ink: '#000a0a',
  accent: '#9bc9ad',
  highlight: '#f2ee72',
  coffee: '#3b1f0e',
  crema: '#7d451d',
  milk: '#fef6ec',
  surface: '#fef6ec',
  text: '#000a0a',
  radius: '1.25rem',
  font: 'Poppins, "Open Sans", system-ui, sans-serif',
});

export const DEFAULT_MESSAGES: Readonly<CoffeeLoaderMessages> = Object.freeze({
  title: 'Votre café se prépare',
  steps: Object.freeze([
    'Mouture des grains…',
    'Tassage du café…',
    'Le café coule…',
    'Encore quelques gouttes…',
  ]),
  done: 'Votre café est prêt !',
  cancel: 'Annuler',
  progress: '{percent} %',
  indeterminate: 'Préparation en cours',
});

export const DEFAULT_COMPLETE_DELAY = 1200;
export const DEFAULT_ANNOUNCE_INTERVAL = 2000;
export const DEFAULT_MESSAGE_INTERVAL = 3000;

/** Nom CSS de chaque clé de thème. */
export const THEME_PROPERTIES: Readonly<Record<keyof CoffeeLoaderTheme, string>> = Object.freeze({
  primary: '--lcl-primary',
  ink: '--lcl-ink',
  accent: '--lcl-accent',
  highlight: '--lcl-highlight',
  coffee: '--lcl-coffee',
  crema: '--lcl-crema',
  milk: '--lcl-milk',
  surface: '--lcl-surface',
  text: '--lcl-text',
  radius: '--lcl-radius',
  font: '--lcl-font',
});
