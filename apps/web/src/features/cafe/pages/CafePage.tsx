import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, PageHeading } from '../../../design';
import { CoffeePreview } from '../components/CoffeePreview';
import { CopyBlock } from '../components/CopyBlock';
import { SandboxControls } from '../components/SandboxControls';
import { buildSnippet, DEFAULT_SANDBOX, PACKAGE_NAME, toLoaderOptions, type SandboxConfig } from '../sandbox';
import { useCoffeeLoader } from '../useCoffeeLoader';
import styles from './CafePage.module.css';

const NPM_URL = `https://www.npmjs.com/package/${PACKAGE_NAME}`;
const SOURCE_URL = 'https://github.com/Les-K-Lopards/NuitInfo2026/tree/main/packages/litha-coffee-loader';
/** Durée de la démo : 20 pas de 5 % toutes les 200 ms (4 s). */
const DEMO_STEP = 5;
const DEMO_TICK = 200;

const ELEMENT_SNIPPET = `<script type="module">
  import '${PACKAGE_NAME}/auto';
</script>

<litha-coffee-loader id="cafe" heading="Chargement" drink="latte" dismissible></litha-coffee-loader>
<script type="module">
  const cafe = document.getElementById('cafe');
  cafe.open();
  cafe.progress = 42;
</script>`;

const USES: ReadonlyArray<{ where: string; how: string }> = [
  { where: 'Visite 3D', how: 'progression réelle du téléchargement des salles, octet par octet' },
  { where: 'Casino du Temps', how: 'pendant que Fortuna invente une carte (durée inconnue)' },
  { where: 'Argus', how: 'pendant qu’Argus lit votre réponse (durée inconnue)' },
  { where: 'Salles du musée', how: 'un message différent pour chaque salle, de l’espace au vivant' },
];

const A11Y_POINTS: readonly string[] = [
  'Modale <dialog> native : focus piégé, arrière-plan inerte, focus rendu à la fermeture.',
  'Barre de progression nommée, sans valeur en mode indéterminé.',
  'Annonces polies au lecteur d’écran, au plus une toutes les 2 secondes.',
  'Mouvement réduit respecté : étapes statiques de 25 % et texte, rien ne clignote.',
  'Échap ne ferme que si vous l’autorisez ; aucun son ; zoom 200 % sans perte.',
];

/** Lance la vraie modale avec les réglages : progression simulée ou attente indéterminée de 4 s. */
function useDemo(config: SandboxConfig) {
  const loader = useCoffeeLoader(toLoaderOptions(config));
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  return useCallback(() => {
    stop();
    loader.open();
    let value = 0;
    if (!config.indeterminate) {
      loader.setProgress(value);
    }
    timer.current = setInterval(() => {
      value += DEMO_STEP;
      if (!config.indeterminate) {
        loader.setProgress(value);
      }
      if (value >= 100) {
        stop();
        void loader.complete();
      }
    }, DEMO_TICK);
  }, [config.indeterminate, loader, stop]);
}

export default function CafePage() {
  const [config, setConfig] = useState<SandboxConfig>(DEFAULT_SANDBOX);
  const update = useCallback((changes: Partial<SandboxConfig>) => {
    setConfig((current) => ({ ...current, ...changes }));
  }, []);
  const launch = useDemo(config);

  return (
    <article className={styles.page}>
      <div className={styles.hero}>
        <PageHeading eyebrow="Activités · défi Litha">Café Litha</PageHeading>
        <p className={styles.lead}>
          Dans Mnémosyne, chaque attente est servie par une machine à café Litha Espresso : le café coule et le verre
          se remplit au rythme du vrai chargement. Cette animation d’attente (un « loader ») est un paquet npm
          autonome et accessible, que vous pouvez réutiliser dans n’importe quel site.
        </p>
        <ul className={styles.links}>
          <li>
            <a href={NPM_URL}>Le paquet sur npm</a>
          </li>
          <li>
            <a href={SOURCE_URL}>Code source et documentation</a>
          </li>
        </ul>
      </div>

      <section className={styles.section} aria-labelledby="sandbox-title">
        <h2 id="sandbox-title">Essayer la machine</h2>
        <p>Réglez la machine : l’aperçu et le code ci-dessous se mettent à jour en direct.</p>
        <div className={styles.sandbox}>
          <SandboxControls config={config} onChange={update} />
          <div className={styles.stage}>
            <CoffeePreview config={config} />
            <p className={styles.hint}>
              L’aperçu est visuel. « Lancer la démo » ouvre la vraie modale accessible, au clavier comme au lecteur
              d’écran.
            </p>
            <div className={styles.actions}>
              <Button onClick={launch}>Lancer la démo</Button>
              <Button variant="secondary" onClick={() => setConfig(DEFAULT_SANDBOX)}>
                Réinitialiser
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="code-title">
        <h2 id="code-title">Code à copier</h2>
        <CopyBlock label="Installation" code={`npm install ${PACKAGE_NAME}`} />
        <CopyBlock label="Votre configuration (JavaScript)" code={buildSnippet(config)} />
        <CopyBlock label="Sans JavaScript à écrire : le Web Component" code={ELEMENT_SNIPPET} />
      </section>

      <section className={styles.section} aria-labelledby="uses-title">
        <h2 id="uses-title">Où le croiser dans le musée</h2>
        <dl className={styles.uses}>
          {USES.map(({ where, how }) => (
            <div key={where}>
              <dt>{where}</dt>
              <dd>{how}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="a11y-title">
        <h2 id="a11y-title">Accessible par conception</h2>
        <ul className={styles.points}>
          {A11Y_POINTS.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
