import { createTypingRecorder, MAX_ANSWER_CHARS, type TypingRecorder, type TypingSignals } from '@mnemosyne/core/detective';
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import styles from '../Argus.module.css';
import type { ArgusCopy } from '../copy';

export type AnswerFormProps = Readonly<{
  copy: ArgusCopy;
  /** Change à chaque nouvelle question : la mesure de frappe repart de zéro. */
  questionKey: number;
  busy: boolean;
  onSubmit: (answer: string, signals: TypingSignals) => void;
  now?: (() => number) | undefined;
}>;

const performanceNow = (): number => performance.now();

export function AnswerForm({ copy, questionKey, busy, onSubmit, now = performanceNow }: AnswerFormProps) {
  const [answer, setAnswer] = useState('');
  const [assistive, setAssistive] = useState(false);
  const recorder = useRef<TypingRecorder>(createTypingRecorder(0));
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    field.current?.focus();
  }, []);

  useEffect(() => {
    recorder.current = createTypingRecorder(now());
  }, [questionKey, now]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') recorder.current.tabHidden();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || answer.trim().length === 0) return;
    onSubmit(answer, recorder.current.snapshot(now(), assistive));
    setAnswer('');
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} aria-busy={busy}>
      <label htmlFor="argus-answer" className={styles.label}>
        {copy.answerLabel}
      </label>
      <textarea
        id="argus-answer"
        ref={field}
        className={styles.textarea}
        rows={3}
        maxLength={MAX_ANSWER_CHARS}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => recorder.current.keyDown(e.key, now())}
        onPaste={(e: ClipboardEvent<HTMLTextAreaElement>) => recorder.current.paste(e.clipboardData.getData('text').length)}
      />
      <div className={styles.check}>
        <input id="argus-assistive" type="checkbox" checked={assistive} onChange={(e) => setAssistive(e.target.checked)} aria-describedby="argus-assistive-hint" />
        <label htmlFor="argus-assistive">{copy.assistiveLabel}</label>
        <p id="argus-assistive-hint" className={styles.hint}>
          {copy.assistiveHint}
        </p>
      </div>
      <button type="submit" className={styles.primary} aria-disabled={busy || answer.trim().length === 0}>
        {busy ? copy.waiting : copy.sendButton}
      </button>
    </form>
  );
}
