import { useId, useState, type FormEvent } from 'react';
import type { Exhibit } from '@mnemosyne/core/museum';
import { Button } from '../../design/Button';
import { LiveRegion } from '../../design/LiveRegion';
import styles from './ExhibitCard.module.css';

type Quiz = NonNullable<Exhibit['quiz']>;

export type ExhibitQuizProps = Readonly<{
  quiz: Quiz;
  /** Appelé avec le résultat de la réponse validée. */
  onAnswer: (correct: boolean) => void;
  /** Texte ajouté au message de réussite (jetons gagnés…). */
  rewardText?: string;
}>;

/** Quiz d'une œuvre : une question à choix unique, sans limite de temps, résultat annoncé. */
export function ExhibitQuiz({ quiz, onAnswer, rewardText }: ExhibitQuizProps) {
  const name = useId();
  const [choice, setChoice] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<boolean | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (choice === null) {
      return;
    }
    const correct = choice === quiz.answerIndex;
    setSubmitted(correct);
    onAnswer(correct);
  };

  const answer = quiz.choices[quiz.answerIndex] ?? '';
  let feedback = '';
  if (submitted === true) {
    feedback = ['Bonne réponse !', rewardText, quiz.explanation].filter(Boolean).join(' ');
  } else if (submitted === false) {
    feedback = `Pas tout à fait : la bonne réponse était « ${answer} ». ${quiz.explanation}`;
  }

  return (
    <form className={styles.quiz} onSubmit={submit}>
      <fieldset className={styles.quizFieldset} disabled={submitted !== null}>
        <legend className={styles.quizLegend}>{quiz.question}</legend>
        {quiz.choices.map((label, index) => (
          <label key={label} className={styles.choice}>
            <input
              type="radio"
              name={name}
              value={index}
              checked={choice === index}
              onChange={() => setChoice(index)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {submitted === null ? (
        <Button type="submit" disabled={choice === null}>
          Valider ma réponse
        </Button>
      ) : null}
      <LiveRegion visible message={feedback} className={styles.quizFeedback} />
    </form>
  );
}
