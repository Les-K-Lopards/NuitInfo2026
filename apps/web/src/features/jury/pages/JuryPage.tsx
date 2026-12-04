import { Link } from 'react-router';
import { REPOSITORY_URL } from '../../../app/shell/navigation';
import { ExternalLink } from '../../../design/ExternalLink';
import { PageHeading } from '../../../design/PageHeading';
import { JURY_CHALLENGES } from '../challenges';
import styles from './JuryPage.module.css';

/** Adresse absolue d'un point d'entrée du site courant (celle à donner à un assistant MCP). */
function absoluteUrl(path: string): string {
  return new URL(path, globalThis.location.href).href;
}

/** Lien « Où » : page du site, ou dépôt public ouvert dans un nouvel onglet. */
function WhereLink({ path, label }: Readonly<{ path: string; label: string }>) {
  return path.startsWith('https://') ? (
    <ExternalLink href={path}>{label}</ExternalLink>
  ) : (
    <Link to={path}>{label}</Link>
  );
}

/** Guide du jury : où trouver chaque défi, comment l'essayer et ce qu'il apporte. */
export default function JuryPage() {
  return (
    <>
      <PageHeading eyebrow="Nuit de l’Info 2026" documentTitle="Espace jury">
        Guide du jury
      </PageHeading>
      <p className={styles.lead}>
        Mnémosyne est un musée en ligne qui couvre 2006 à 2046. Le sujet national et les cinq défis
        y sont intégrés : le menu a quatre rubriques (Le musée, Visite 3D, Activités, Livre d’or).
        Voici où trouver chaque défi et comment l’essayer, en une minute ; chaque dossier détaillé
        est dans le dépôt public.
      </p>
      <ol className={styles.list}>
        {JURY_CHALLENGES.map((challenge) => (
          <li key={challenge.id} className={styles.item}>
            <h2 className={styles.title}>{challenge.title}</h2>
            <dl className={styles.facts}>
              <dt>Où</dt>
              <dd>
                <WhereLink path={challenge.path} label={challenge.where} />
              </dd>
              {challenge.endpoint && (
                <>
                  <dt>Adresse à brancher</dt>
                  <dd>
                    <code className={styles.endpoint}>{absoluteUrl(challenge.endpoint)}</code>
                  </dd>
                </>
              )}
              <dt>Comment l’essayer</dt>
              <dd>{challenge.how}</dd>
              <dt>Valeur pour le visiteur</dt>
              <dd>{challenge.value}</dd>
              <dt>Rôle de l’IA ou de l’algorithme</dt>
              <dd>{challenge.ai}</dd>
              <dt>Dossier</dt>
              <dd>
                <ExternalLink href={challenge.dossier.href}>{challenge.dossier.label}</ExternalLink>
              </dd>
            </dl>
          </li>
        ))}
      </ol>
      <section aria-labelledby="jury-acces">
        <h2 id="jury-acces" className={styles.title}>
          Accessibilité et qualité
        </h2>
        <p>
          Navigation entière au clavier, contrastes AA, thème à contraste élevé, texte jusqu’à 200
          %, mouvement réduit respecté, textes en facile à lire et lecture à voix haute. Les
          réglages sont dans la page <Link to="/accessibilite">Accessibilité et réglages</Link>. Le
          code source est libre : <ExternalLink href={REPOSITORY_URL}>dépôt du projet</ExternalLink>
          .
        </p>
      </section>
    </>
  );
}
