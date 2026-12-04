import { REPOSITORY_URL } from '../../../app/shell/navigation';
import { ExternalLink } from '../../../design/ExternalLink';
import { PageHeading } from '../../../design/PageHeading';
import { A11ySettingsForm } from '../A11ySettingsForm';
import { selectPreferences, useA11yStore } from '../store';
import styles from './AccessibilityPage.module.css';

const MEASURES = [
  'Navigation complète au clavier, focus toujours visible, lien « Aller au contenu ».',
  'Contrastes vérifiés automatiquement (niveau AA) pour le thème galerie, les couleurs des salles et le thème contraste élevé.',
  'Textes faciles à lire et à comprendre (FALC) pour chaque œuvre, lecture audio sur demande.',
  'Animations réduites automatiquement si votre système le demande ; aucun clignotement, aucune limite de temps.',
  'Une alternative en 2D à la visite en 3D, et une version texte de chaque résultat de jeu.',
  'Sons coupés par défaut ; résultats des jeux et des recherches annoncés aux lecteurs d’écran.',
  'Zoom jusqu’à 200 % et taille de texte réglable sans perte de contenu ; aucune page ne défile en largeur dès 320 px.',
];

const LIMITS = [
  'La scène 3D ne peut pas être entièrement décrite : utilisez les salles en 2D, qui présentent les mêmes œuvres.',
  'La lecture audio dépend de la synthèse vocale de votre navigateur.',
  'Les textes générés par une IA (explications, croupière, détective) peuvent contenir des imprécisions.',
];

export default function AccessibilityPage() {
  const state = useA11yStore();
  return (
    <>
      <PageHeading eyebrow="Un musée pour toutes et tous">Accessibilité et réglages</PageHeading>
      <section aria-labelledby="reglages" className={styles.section}>
        <h2 id="reglages">Vos réglages</h2>
        <p>Ils s’appliquent tout de suite à tout le musée et restent dans votre navigateur.</p>
        <A11ySettingsForm
          preferences={selectPreferences(state)}
          onChange={state.update}
          onReset={state.reset}
        />
      </section>

      <section aria-labelledby="declaration" className={styles.section}>
        <h2 id="declaration">Déclaration d’accessibilité</h2>
        <p>
          Mnémosyne vise le niveau AA des règles WCAG 2.2 (référentiel RGAA). Le site est{' '}
          <strong>partiellement conforme</strong> : il n’a pas fait l’objet d’un audit indépendant,
          mais chaque page est testée automatiquement (axe-core) et vérifiée au clavier et au
          lecteur d’écran.
        </p>
        <h3>Ce que nous avons mis en place</h3>
        <ul>
          {MEASURES.map((measure) => (
            <li key={measure}>{measure}</li>
          ))}
        </ul>
        <h3>Limites connues</h3>
        <ul>
          {LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
        <h3>Nous signaler un problème</h3>
        <p>
          Un obstacle vous empêche de visiter ? Dites-le-nous en ouvrant un ticket sur le{' '}
          <ExternalLink href={`${REPOSITORY_URL}/issues`}>dépôt du projet</ExternalLink> : nous
          corrigerons au plus vite.
        </p>
      </section>
    </>
  );
}
