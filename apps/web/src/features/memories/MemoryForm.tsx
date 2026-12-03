import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button, LiveRegion } from '../../design';
import { useCoffeeLoader } from '../cafe/useCoffeeLoader';
import { messageOf, proposeMemory, type MemoryDraft, type ProposalStatus } from './api';
import styles from './MemoryForm.module.css';

export const LIMITS = {
  title: { min: 3, max: 80 },
  text: { min: 10, max: 600 },
  pseudo: { min: 2, max: 30 },
  year: { min: 2006, max: 2046 },
} as const;

const EMPTY: MemoryDraft = { title: '', year: 2046, text: '', pseudo: '', website: '' };

type Feedback = { tone: ProposalStatus | 'error'; message: string };

export type MemoryFormProps = Readonly<{
  /** Called after a memory is published, to refresh the list. */
  onPublished: () => void;
}>;

/** Guestbook form: every field labelled, constraints announced, result read out by a live region. */
export function MemoryForm({ onPublished }: MemoryFormProps) {
  const id = useId();
  const [draft, setDraft] = useState<MemoryDraft>(EMPTY);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const loader = useCoffeeLoader({ context: 'guestbook' });

  const update =
    (field: keyof MemoryDraft) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = field === 'year' ? Number(event.target.value) : event.target.value;
      setDraft((current) => ({ ...current, [field]: value }));
    };

  async function send(): Promise<void> {
    setSending(true);
    setFeedback(null);
    try {
      const result = await loader.run(() => proposeMemory(draft), { openDelay: 400 });
      setFeedback({ tone: result.status, message: result.message });
      if (result.status !== 'rejected') {
        setDraft(EMPTY);
      }
      if (result.status === 'published') {
        onPublished();
      }
    } catch (error) {
      setFeedback({ tone: 'error', message: messageOf(error) });
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void send();
  }

  const isError = feedback?.tone === 'error' || feedback?.tone === 'rejected';

  return (
    <form className={styles.form} onSubmit={handleSubmit} aria-describedby={`${id}-notice`}>
      <p id={`${id}-notice`} className={styles.notice}>
        Avant publication, votre souvenir est relu automatiquement : des règles simples, puis une IA de modération
        qui reçoit son texte. N’indiquez aucune donnée personnelle (nom complet, adresse, téléphone).
      </p>

      <div className={styles.field}>
        <label htmlFor={`${id}-title`}>Titre du souvenir</label>
        <input
          id={`${id}-title`}
          name="title"
          required
          minLength={LIMITS.title.min}
          maxLength={LIMITS.title.max}
          value={draft.title}
          onChange={update('title')}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-year`}>Année du souvenir</label>
        <p id={`${id}-year-hint`} className={styles.hint}>
          Entre {LIMITS.year.min} et {LIMITS.year.max} : réel jusqu’en 2026, imaginé au-delà.
        </p>
        <input
          id={`${id}-year`}
          name="year"
          type="number"
          inputMode="numeric"
          required
          min={LIMITS.year.min}
          max={LIMITS.year.max}
          aria-describedby={`${id}-year-hint`}
          value={draft.year}
          onChange={update('year')}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-text`}>Votre souvenir</label>
        <p id={`${id}-text-hint`} className={styles.hint}>
          De {LIMITS.text.min} à {LIMITS.text.max} caractères ({draft.text.length} saisis). Pas de lien.
        </p>
        <textarea
          id={`${id}-text`}
          name="text"
          rows={5}
          required
          minLength={LIMITS.text.min}
          maxLength={LIMITS.text.max}
          aria-describedby={`${id}-text-hint`}
          value={draft.text}
          onChange={update('text')}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-pseudo`}>Pseudo</label>
        <input
          id={`${id}-pseudo`}
          name="pseudo"
          required
          autoComplete="nickname"
          minLength={LIMITS.pseudo.min}
          maxLength={LIMITS.pseudo.max}
          value={draft.pseudo}
          onChange={update('pseudo')}
        />
      </div>

      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor={`${id}-website`}>Ne pas remplir ce champ</label>
        <input
          id={`${id}-website`}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={draft.website}
          onChange={update('website')}
        />
      </div>

      <Button type="submit" disabled={sending}>
        {sending ? 'Envoi en cours…' : 'Déposer mon souvenir'}
      </Button>

      <LiveRegion
        visible
        message={feedback?.message ?? ''}
        className={isError ? styles.error : styles.success}
      />
    </form>
  );
}
