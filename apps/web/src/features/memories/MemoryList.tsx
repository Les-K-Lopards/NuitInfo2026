import { Card, Tag } from '../../design';
import type { PublicMemory } from './api';
import styles from './MemoryList.module.css';

const LAST_ARCHIVE_YEAR = 2026;

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' });

export type MemoryListProps = Readonly<{
  memories: readonly PublicMemory[] | null;
  error: string;
}>;

function MemoryItem({ memory }: Readonly<{ memory: PublicMemory }>) {
  const future = memory.year > LAST_ARCHIVE_YEAR;
  return (
    <Card
      as="article"
      headingLevel={3}
      title={memory.title}
      eyebrow={
        <>
          <Tag tone={future ? 'future' : 'archive'}>{future ? 'Souvenir du futur' : 'Souvenir réel'}</Tag> {memory.year}
        </>
      }
      footer={
        <p className={styles.meta}>
          Par {memory.pseudo}
          {memory.source === 'mcp' ? ' (déposé via un assistant IA)' : ''}, le{' '}
          <time dateTime={memory.createdAt}>{dateFormat.format(new Date(memory.createdAt))}</time>
        </p>
      }
    >
      <p className={styles.text}>{memory.text}</p>
    </Card>
  );
}

/** Published memories; texts are rendered as plain text (never HTML). */
export function MemoryList({ memories, error }: MemoryListProps) {
  if (error !== '') {
    return <p className={styles.state}>{error}</p>;
  }
  if (memories === null) {
    return <p className={styles.state}>Chargement des souvenirs…</p>;
  }
  if (memories.length === 0) {
    return <p className={styles.state}>Aucun souvenir pour l’instant : soyez la première ou le premier à écrire !</p>;
  }
  return (
    <ul className={styles.list}>
      {memories.map((memory) => (
        <li key={memory.id}>
          <MemoryItem memory={memory} />
        </li>
      ))}
    </ul>
  );
}
