# ☕ @k-lopards/litha-coffee-loader

Une modale de chargement **accessible** où une **machine à café Litha Espresso** fait couler un café et **remplit un verre au rythme de votre progression réelle**.

- **Zéro dépendance**, sans framework : API JavaScript impérative **et** Web Component `<litha-coffee-loader>`.
- Progression **réelle 0 → 100 %** ou **mode indéterminé**, et un helper `trackFetchProgress()` qui mesure un vrai téléchargement.
- Modale **`<dialog>` native** : focus piégé, arrière-plan inerte, focus restauré, Échap si vous l'autorisez.
- **Accessible** (WCAG 2.2 AA) : `role="progressbar"`, annonces polies et espacées, **`prefers-reduced-motion`** respecté, aucun son.
- **Responsive**, thème par **propriétés CSS personnalisées**, messages personnalisables, 4 boissons.
- Builds **ESM + UMD + `.d.ts`**, ~7 ko gzip.

Créé par l'équipe **Les K-Lopards** pour la Nuit de l'Info 2026 (défi Litha « Coffee Loading »). Démo en ligne : page **Café Litha** du musée Mnémosyne (`/cafe-litha`).

## Installation

```bash
npm install @k-lopards/litha-coffee-loader
```

Ou directement dans une page, sans outil de build :

```html
<script src="https://unpkg.com/@k-lopards/litha-coffee-loader"></script>
<!-- expose window.LithaCoffeeLoader et déclare <litha-coffee-loader> -->
```

## Démarrage rapide

```js
import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';

const loader = new CoffeeLoader({ messages: { title: 'Chargement du musée' } });
loader.open();             // ouvre la modale (mode indéterminé)
loader.setProgress(42);    // passe en progression réelle : 42 %
await loader.complete();   // « Votre café est prêt ! », puis fermeture
```

### Progression réelle d'un téléchargement

```js
import { CoffeeLoader, trackFetchProgress } from '@k-lopards/litha-coffee-loader';

const loader = new CoffeeLoader({ messages: { title: 'Téléchargement de la salle 3D' } }).open();
const response = trackFetchProgress(await fetch('/models/musee.glb'), loader);
const buffer = await response.arrayBuffer(); // le verre se remplit au fil des octets reçus
await loader.complete();
```

Sans en-tête `Content-Length`, le loader reste en mode indéterminé jusqu'à la fin. Vous pouvez aussi passer une fonction : `trackFetchProgress(response, ({ loaded, total, percent, done }) => …)`.

### Web Component

```html
<script type="module">
  import '@k-lopards/litha-coffee-loader/auto'; // déclare <litha-coffee-loader>
</script>

<litha-coffee-loader id="cafe" heading="Préparation de votre visite" drink="cappuccino" dismissible></litha-coffee-loader>

<script type="module">
  const cafe = document.getElementById('cafe');
  cafe.open();
  cafe.progress = 60;            // ou cafe.setAttribute('progress', '60')
  cafe.addEventListener('litha-close', (event) => console.info(event.detail.reason));
  await cafe.complete();
</script>
```

Avec `import { defineCoffeeLoaderElement } from '@k-lopards/litha-coffee-loader'`, vous choisissez quand (et sous quel nom) déclarer l'élément : `defineCoffeeLoaderElement('mon-cafe')`.

## API

### `new CoffeeLoader(options?)`

| Option | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `messages` | `Partial<CoffeeLoaderMessages>` | messages français | Titre, étapes, message final, bouton, format du pourcentage |
| `theme` | `Partial<CoffeeLoaderTheme>` | couleurs Litha | Couleurs, rayon, police (voir [Personnalisation](#personnalisation)) |
| `progress` | `number` (0–100) | — | Progression initiale ; absente ⇒ mode indéterminé |
| `drink` | `'espresso' \| 'lungo' \| 'cappuccino' \| 'latte'` | `'espresso'` | Boisson : niveau final, mousse, couleur |
| `dismissible` | `boolean` | `false` | Échap et bouton « Annuler » ferment la modale |
| `reducedMotion` | `'auto' \| 'always' \| 'never'` | `'auto'` | `auto` suit `prefers-reduced-motion` |
| `container` | `HTMLElement` | `document.body` | Où monter la modale |
| `inline` | `boolean` | `false` | Affiche la carte dans le flux de `container`, sans modale ni déplacement du focus (aperçu, zone de chargement locale) |
| `completeDelay` | `number` (ms) | `1200` | Durée d'affichage de « Votre café est prêt ! » |
| `announceInterval` | `number` (ms) | `2000` | Délai minimal entre deux annonces au lecteur d'écran |
| `messageInterval` | `number` (ms) | `3000` | Rotation des messages en mode indéterminé |

| Méthode | Retour | Rôle |
| --- | --- | --- |
| `open()` | `this` | Ouvre la modale (sans effet si déjà ouverte) et mémorise l'élément focalisé |
| `setProgress(value)` | `this` | Progression 0–100 (bornée) ; `null` ⇒ mode indéterminé |
| `setIndeterminate()` | `this` | Raccourci de `setProgress(null)` |
| `setMessage(text)` | `this` | Message libre ; `null` revient aux messages d'étape |
| `setMessages(messages)` | `this` | Fusionne de nouveaux messages |
| `setTheme(theme)` | `this` | Change les couleurs (`null` ⇒ valeur par défaut) |
| `setDrink(drink)` | `this` | Change la boisson |
| `setDismissible(bool)` | `this` | Autorise ou non la fermeture par l'utilisateur |
| `setReducedMotion(setting)` | `this` | Force ou suit le mouvement réduit |
| `complete()` | `Promise<void>` | Verre plein, « Votre café est prêt ! », fermeture après `completeDelay` |
| `close()` | `this` | Ferme tout de suite |
| `destroy()` | `void` | Ferme, retire le DOM et les écouteurs |
| `on(type, listener)` | `() => void` | `addEventListener` typé ; renvoie le désabonnement |

| Propriété (lecture) | Type |
| --- | --- |
| `isOpen` | `boolean` |
| `progress` | `number \| null` |
| `reducedMotion` | `boolean` |

**Événements** (`CustomEvent`, aussi via `addEventListener`) : `open`, `progress` (`detail.value`), `complete`, `cancel`, `close` (`detail.reason` : `'complete' | 'cancel' | 'api'`).

### `<litha-coffee-loader>`

| Attribut | Rôle |
| --- | --- |
| `open` | Présent ⇒ modale ouverte (retiré automatiquement à la fermeture) |
| `progress` | 0–100 ; absent ⇒ indéterminé |
| `heading` | Titre de la modale |
| `message` | Message libre |
| `drink` | `espresso`, `lungo`, `cappuccino`, `latte` |
| `dismissible` | Autorise Échap et « Annuler » |
| `reduced-motion` | `always` (ou vide), `never` ; absent ⇒ préférence système |

Méthodes : `open()`, `close()`, `complete()`, `setProgress(value)` ; propriétés `progress` et `loader` (l'instance `CoffeeLoader`). Événements : `litha-open`, `litha-progress`, `litha-complete`, `litha-cancel`, `litha-close` (ils remontent et traversent le shadow DOM).

### `trackFetchProgress(response, sink)`

Renvoie une **nouvelle `Response`** équivalente que vous lisez normalement. `sink` est un objet doté de `setProgress` (un `CoffeeLoader`) ou une fonction recevant `{ loaded, total, percent, done }`. Un corps compressé peut dépasser `Content-Length` : la progression est plafonnée à 99 % jusqu'à la fin réelle.

## Personnalisation

### Couleurs et formes

Toutes les couleurs sont des propriétés CSS personnalisées. Définissez-les où vous voulez (elles traversent le shadow DOM) :

```css
:root {
  --lcl-primary: #165c2e;   /* carrosserie (vert Litha) */
  --lcl-ink: #000a0a;       /* pièces sombres */
  --lcl-accent: #9bc9ad;    /* vapeur, sous-titre (sauge Litha) */
  --lcl-highlight: #f2ee72; /* voyant (jaune Litha) */
  --lcl-coffee: #3b1f0e;
  --lcl-crema: #7d451d;
  --lcl-milk: #fef6ec;
  --lcl-surface: #fef6ec;   /* fond de la carte */
  --lcl-text: #000a0a;
  --lcl-radius: 1.25rem;
  --lcl-font: Poppins, system-ui, sans-serif;
}
```

… ou en JavaScript : `new CoffeeLoader({ theme: { primary: '#7d451d', radius: '0.5rem' } })`. Les couleurs par défaut sont celles du site de Litha Espresso. Vérifiez le contraste (≥ 4,5:1) entre `text`/`primary` et `surface` si vous les changez.

Les parties internes sont exposées pour `::part()` : `dialog`, `card`, `title`, `percent`, `message`, `cancel`.

### Messages

```js
new CoffeeLoader({
  messages: {
    title: 'La croupière réfléchit',
    steps: ['Elle mélange les cartes…', 'Elle bluffe peut-être…'],
    done: 'À vous de jouer !',
    cancel: 'Annuler',
    progress: '{percent} %',
    indeterminate: 'Réflexion en cours',
  },
});
```

En mode déterminé, les étapes se répartissent sur 0 → 100 % ; en mode indéterminé, elles défilent toutes les `messageInterval` ms.

## Accessibilité

- **Modale native** : `showModal()` piège le focus et rend l'arrière-plan inerte ; le focus revient sur l'élément d'origine à la fermeture. Navigateurs sans `<dialog>` : repli en position fixe avec `aria-modal="true"`.
- **Échap** ne ferme la modale que si `dismissible` est activé (un bouton « Annuler » apparaît alors et reçoit le focus).
- **Progression** : la scène porte `role="progressbar"`, nommée par le titre, avec `aria-valuenow` et `aria-valuetext` en mode déterminé et **sans `aria-valuenow` en mode indéterminé**.
- **Annonces** : une région `role="status"` polie annonce l'ouverture, chaque palier de 25 % et la fin, **au plus une fois toutes les 2 s**.
- **Mouvement réduit** (`prefers-reduced-motion: reduce` ou `reducedMotion: 'always'`) : aucune animation ; le verre se remplit par **paliers de 25 %**, le pourcentage et les messages restent affichés.
- Rien ne clignote (voyant : 1 pulsation toutes les 2 s), aucune limite de temps, **aucun son**, mode contraste élevé (`forced-colors`) pris en charge, zoom 200 % sans perte.
- Le dessin SVG est décoratif (`aria-hidden`) : toute l'information passe par le texte.

## Exemples par framework

### React

```tsx
import { useEffect, useRef } from 'react';
import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';

export function useCoffeeLoader(options?: ConstructorParameters<typeof CoffeeLoader>[0]) {
  const ref = useRef<CoffeeLoader | null>(null);
  useEffect(() => {
    ref.current = new CoffeeLoader(options);
    return () => ref.current?.destroy();
  }, []);
  return ref;
}

// const loader = useCoffeeLoader({ drink: 'latte' });
// <button onClick={() => loader.current?.open()}>Charger</button>
```

### Vue 3

```vue
<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';

const loader = new CoffeeLoader({ messages: { title: 'Chargement' } });
onBeforeUnmount(() => loader.destroy());

async function load() {
  loader.open();
  loader.setProgress(50);
  await loader.complete();
}
</script>

<template><button type="button" @click="load">Charger</button></template>
```

### Angular

```ts
import { Component, OnDestroy } from '@angular/core';
import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';

@Component({ selector: 'app-load', template: `<button type="button" (click)="load()">Charger</button>` })
export class LoadComponent implements OnDestroy {
  private readonly loader = new CoffeeLoader();

  async load(): Promise<void> {
    this.loader.open().setProgress(30);
    await this.loader.complete();
  }

  ngOnDestroy(): void {
    this.loader.destroy();
  }
}
```

(Pour utiliser `<litha-coffee-loader>` dans un template Angular, ajoutez `CUSTOM_ELEMENTS_SCHEMA`.)

### `<script>` sans build

```html
<script src="https://unpkg.com/@k-lopards/litha-coffee-loader"></script>
<script>
  const loader = new LithaCoffeeLoader.CoffeeLoader({ dismissible: true });
  loader.open();
  let value = 0;
  const timer = setInterval(() => {
    value += 10;
    loader.setProgress(value);
    if (value >= 100) {
      clearInterval(timer);
      loader.complete();
    }
  }, 400);
</script>
```

## Compatibilité

Navigateurs modernes (Chrome/Edge 111+, Firefox 113+, Safari 16.2+ : `<dialog>`, Custom Elements, shadow DOM, `color-mix()`). Import sans danger côté serveur (SSR) : rien ne touche au DOM avant `new CoffeeLoader()` ou `defineCoffeeLoaderElement()`.

## Développement

```bash
npm run build -w packages/litha-coffee-loader      # ESM + UMD + .d.ts dans dist/
npm run test:unit -w packages/litha-coffee-loader  # Vitest + jsdom + axe, couverture ≥ 90 %
```

Démo autonome : `packages/litha-coffee-loader/demo/index.html` (après `build`).

## Licence

MIT © Les K-Lopards. « Litha Espresso » est une marque de son propriétaire ; ses couleurs sont utilisées ici dans le cadre du défi Nuit de l'Info 2026 proposé par Litha.
