import { exhibits } from '@mnemosyne/content';
import { PageHeading } from '../../../design/PageHeading';
import { ExternalLink } from '../../../design/ExternalLink';
import { REPOSITORY_URL } from '../../../app/shell/navigation';
import styles from './pages.module.css';

interface Credit {
  name: string;
  role: string;
  license: string;
  url: string;
}

const CREDITS: readonly Credit[] = [
  {
    name: 'Atkinson Hyperlegible Next',
    role: 'Police du texte, dessinée pour la lisibilité (Braille Institute), auto-hébergée',
    license: 'SIL Open Font License 1.1',
    url: 'https://www.brailleinstitute.org/freefont/',
  },
  {
    name: 'Archivo',
    role: 'Police des titres (Omnibus-Type), auto-hébergée',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/Omnibus-Type/Archivo',
  },
  { name: 'React et React Router', role: 'Interface', license: 'MIT', url: 'https://react.dev/' },
  { name: 'three.js', role: 'Visite en 3D', license: 'MIT', url: 'https://threejs.org/' },
  { name: 'Hono', role: 'API et serveur MCP', license: 'MIT', url: 'https://hono.dev/' },
  { name: 'Zod', role: 'Validation des données', license: 'MIT', url: 'https://zod.dev/' },
  {
    name: 'Zustand',
    role: 'Réglages et progression gardés dans le navigateur',
    license: 'MIT',
    url: 'https://zustand.docs.pmnd.rs/',
  },
];

export default function CreditsPage() {
  const sources = exhibits.flatMap((exhibit) =>
    exhibit.sources.map((source) => ({ ...source, exhibit: exhibit.title })),
  );
  return (
    <>
      <PageHeading>Crédits</PageHeading>
      <p className={styles.lead}>
        Mnémosyne est créé pendant la Nuit de l’Info 2026 par l’équipe Les K-Lopards. Le code est
        publié sous licence MIT : <ExternalLink href={REPOSITORY_URL}>dépôt du projet</ExternalLink>
        .
      </p>
      <h2>Images, sons et modèles</h2>
      <p>
        Toutes les illustrations des œuvres sont générées par notre propre code (SVG déterministe),
        les sons sont synthésisés dans le navigateur et coupés par défaut, le musée en 3D est
        modélisé par script. Aucune image extérieure n’est utilisée.
      </p>
      <h2>Logiciels et polices</h2>
      <ul>
        {CREDITS.map((credit) => (
          <li key={credit.name}>
            <ExternalLink href={credit.url}>{credit.name}</ExternalLink> : {credit.role} (
            {credit.license})
          </li>
        ))}
      </ul>
      <h2>Sources des faits réels</h2>
      <p>
        Chaque œuvre de 2006 à 2026 s’appuie sur au moins une source. Les œuvres imaginées (2027 à
        2046) sont des fictions et ne citent donc aucune source.
      </p>
      <ul className={styles.sourceList}>
        {sources.map((source) => (
          <li key={`${source.exhibit}-${source.url}`}>
            {source.exhibit} : <ExternalLink href={source.url}>{source.label}</ExternalLink>
          </li>
        ))}
      </ul>
    </>
  );
}
