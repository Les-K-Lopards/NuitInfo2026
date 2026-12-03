import type { DetectiveTurn, TurnResponse, TypingSignals } from '@mnemosyne/core/detective';
import { useCallback, useRef, useState } from 'react';
import { useCoffeeLoader } from '../cafe/useCoffeeLoader';
import { requestTurn } from './api';

/** L'analyse finale seulement : une modale à chaque réplique serait pénible. */
const LOADER_FROM_ANSWER = 5;
const LOADER_DELAY_MS = 400;

export type InterrogationPhase = 'idle' | 'waiting' | 'asking' | 'concluded' | 'quit';

export interface ChatMessage {
  id: number;
  from: 'argus' | 'visitor';
  text: string;
}

export interface InterrogationState {
  phase: InterrogationPhase;
  messages: ChatMessage[];
  turns: DetectiveTurn[];
  /** Dernière réplique d'Argus : c'est la question à laquelle le visiteur répond. */
  question: string;
  latest?: TurnResponse;
}

export const INITIAL_STATE: InterrogationState = {
  phase: 'idle',
  messages: [],
  turns: [],
  question: '',
};

const withMessage = (
  messages: ChatMessage[],
  from: ChatMessage['from'],
  text: string,
): ChatMessage[] => [...messages, { id: messages.length + 1, from, text }];

export type TurnRequester = (turns: readonly DetectiveTurn[]) => Promise<TurnResponse>;

/** Déroulé de l'interrogatoire côté navigateur ; le serveur, lui, ne garde rien. */
export function useInterrogation(request: TurnRequester = requestTurn) {
  const [state, setState] = useState<InterrogationState>(INITIAL_STATE);
  /** Change à chaque départ ou redémarrage : une réponse tardive d'un ancien interrogatoire est ignorée. */
  const generation = useRef(0);
  const loader = useCoffeeLoader({ context: 'argus' });

  const ask = useCallback(
    (turns: DetectiveTurn[]) => {
      const current = generation.current;
      const onResult = (res: TurnResponse) => {
        if (current !== generation.current) return;
        setState((prev) => ({
          phase: res.done ? 'concluded' : 'asking',
          messages: withMessage(prev.messages, 'argus', res.reply),
          turns,
          question: res.reply,
          latest: res,
        }));
      };
      const call =
        turns.length >= LOADER_FROM_ANSWER
          ? loader.run(() => request(turns), { openDelay: LOADER_DELAY_MS })
          : request(turns);
      call.then(onResult).catch(() => undefined);
    },
    [request, loader],
  );

  const start = useCallback(() => {
    generation.current += 1;
    setState({ ...INITIAL_STATE, phase: 'waiting' });
    ask([]);
  }, [ask]);

  const submit = useCallback(
    (answer: string, signals: TypingSignals) => {
      if (state.phase !== 'asking') return;
      const turns = [...state.turns, { question: state.question, answer, signals }];
      setState((prev) => ({
        ...prev,
        phase: 'waiting',
        messages: withMessage(prev.messages, 'visitor', answer),
      }));
      ask(turns);
    },
    [ask, state.phase, state.question, state.turns],
  );

  const quit = useCallback(() => {
    generation.current += 1;
    setState((prev) => ({ ...prev, phase: 'quit' }));
  }, []);

  return { state, start, submit, quit };
}
