import { lazy, Suspense } from 'react';
import { Link } from 'react-router';

const Gallery = lazy(async () => ({ default: (await import('../GalleryPage')).Component }));

export default function Museum3dPage() {
  return (
    <section>
      <h1>Visite en 3D</h1>
      <Link to="/salles">Version 2D</Link>
      <Suspense fallback={<p>Ouverture des galeries…</p>}>
        <Gallery />
      </Suspense>
    </section>
  );
}
