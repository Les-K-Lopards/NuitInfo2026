import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { PageHeading } from '../../../design';

const Gallery = lazy(async () => ({ default: (await import('../GalleryPage')).Component }));

export default function Museum3dPage() {
  return (
    <section>
      <PageHeading>Visite en 3D</PageHeading>
      <Link to="/salles">Version 2D</Link>
      <Suspense fallback={<p>Ouverture des galeries…</p>}>
        <Gallery />
      </Suspense>
    </section>
  );
}
