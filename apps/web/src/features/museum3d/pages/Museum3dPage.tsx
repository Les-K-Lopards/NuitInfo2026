import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { PageHeading } from '../../../design';
import styles from '../gallery.module.css';

const Gallery = lazy(async () => ({ default: (await import('../GalleryPage')).Component }));

export default function Museum3dPage() {
  return (
    <section className={styles.page}>
      <PageHeading>Visite en 3D</PageHeading>
      <div className={styles.intro}>
        <p id="gallery-instructions" className={styles.help}>
          Flèches ↑ ↓ pour avancer et reculer, ← → pour tourner, Q et D pour un pas de côté (A et D
          sur un clavier QWERTY). Glissez dans la scène pour regarder autour de vous. Choisissez une
          œuvre dans la liste pour vous placer devant. Sur écran tactile, utilisez les boutons sous
          la scène.
        </p>
        <p className={styles.alternative}>
          Sans 3D, les mêmes œuvres sont dans la <Link to="/salles">version 2D du musée</Link>.
        </p>
      </div>
      <Suspense fallback={<p role="status">Ouverture des galeries…</p>}>
        <Gallery />
      </Suspense>
    </section>
  );
}
