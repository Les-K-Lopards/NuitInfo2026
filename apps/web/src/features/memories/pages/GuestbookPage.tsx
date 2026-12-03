import { useCallback, useEffect, useState } from 'react';
import { PageHeading } from '../../../design';
import { fetchMemories, messageOf, type PublicMemory } from '../api';
import { MemoryForm } from '../MemoryForm';
import { MemoryList } from '../MemoryList';
import styles from './GuestbookPage.module.css';

/** `/livre-dor`: visitors leave a real or imagined memory; every entry is moderated before publication. */
export default function GuestbookPage() {
  const [memories, setMemories] = useState<PublicMemory[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    fetchMemories().then(
      (list) => {
        setMemories(list);
        setError('');
      },
      (reason: unknown) => setError(messageOf(reason)),
    );
  }, []);

  useEffect(load, [load]);

  return (
    <div className={styles.page}>
      <PageHeading eyebrow="Mnémosyne">Livre d’or</PageHeading>
      <p className={styles.intro}>
        Nos souvenirs du futur s’effacent. Aidez le musée à s’en souvenir : racontez une réussite humaine que vous
        avez vécue depuis 2006, ou imaginez celle que vous aimeriez voir d’ici 2046.
      </p>

      <section aria-labelledby="livre-dor-deposer" className={styles.section}>
        <h2 id="livre-dor-deposer">Déposer un souvenir</h2>
        <MemoryForm onPublished={load} />
      </section>

      <section aria-labelledby="livre-dor-souvenirs" className={styles.section}>
        <h2 id="livre-dor-souvenirs">Souvenirs des visiteurs</h2>
        <MemoryList memories={memories} error={error} />
      </section>
    </div>
  );
}
