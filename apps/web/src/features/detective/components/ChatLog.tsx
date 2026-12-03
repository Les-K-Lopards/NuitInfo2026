import styles from '../Argus.module.css';
import type { ChatMessage } from '../useInterrogation';

export type ChatLogProps = Readonly<{ messages: readonly ChatMessage[] }>;

/** Historique des échanges ; les sorties d'IA sont rendues comme du texte, jamais comme du HTML. */
export function ChatLog({ messages }: ChatLogProps) {
  if (messages.length === 0) return null;
  return (
    <ol className={styles.log} aria-label="Échanges avec Argus">
      {messages.map((m) => (
        <li key={m.id} className={m.from === 'argus' ? styles.argus : styles.visitor}>
          <p className={styles.speaker}>{m.from === 'argus' ? 'Argus' : 'Vous'}</p>
          <p className={styles.bubble}>{m.text}</p>
        </li>
      ))}
    </ol>
  );
}
