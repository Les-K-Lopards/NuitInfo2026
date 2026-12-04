import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEARNING_REWARDS } from '@mnemosyne/core/casino';
import { makeExhibit } from '../../../../../packages/core/src/museum/search.fixtures';
import { expectNoAxeViolations } from '../../lib/axe';
import { useA11yStore } from '../a11y/store';
import { useCasinoStore } from '../casino/store';
import { ExhibitCard, spokenText } from './ExhibitCard';
import { useVisitStore } from './visitStore';

const quiz = {
  question: 'En quelle année ?',
  choices: ['2005', '2007', '2009'],
  answerIndex: 1,
  explanation: 'Présenté en janvier 2007.',
};
const archive = makeExhibit({
  id: 'smartphone',
  title: 'Le smartphone tactile',
  year: 2007,
  roomId: 'numerique-ia',
  people: ['Apple'],
  happyAccident: true,
  quiz,
});
const future = makeExhibit({
  id: 'jardins',
  title: 'Jardins lunaires',
  year: 2041,
  era: 'future',
  sources: [],
});

function renderCard(card: ReactElement) {
  return render(<MemoryRouter>{card}</MemoryRouter>);
}

beforeEach(() => {
  useVisitStore.getState().reset();
  useA11yStore.getState().reset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ExhibitCard', () => {
  it('présente une œuvre réelle accessible et rapporte des jetons à la découverte', async () => {
    const balance = useCasinoStore.getState().balance;
    const { container } = renderCard(<ExhibitCard exhibit={archive} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Le smartphone tactile' })).toBeTruthy();
    expect(screen.getByText('Année').parentElement?.textContent).toBe('Année 2007');
    expect(screen.getByText('Fait réel')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Salle Numérique & IA' }).getAttribute('href')).toBe(
      '/salles/numerique-ia',
    );
    expect(screen.getByText('Découverte par hasard')).toBeTruthy();
    expect(screen.queryByText('Quiz réussi')).toBeNull();
    expect(screen.getByRole('heading', { level: 3, name: 'Sources' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Petit quiz' })).toBeTruthy();
    expect(screen.getByText('Avec : Apple.')).toBeTruthy();
    expect(useCasinoStore.getState().balance).toBe(balance + LEARNING_REWARDS['exhibit-read']);
    await expectNoAxeViolations(container);
  });

  it('stabilise le souvenir quand le quiz est réussi, une seule fois', async () => {
    renderCard(<ExhibitCard exhibit={archive} headingLevel={3} />);
    const before = useCasinoStore.getState().balance;
    await userEvent.click(screen.getByRole('radio', { name: '2007' }));
    await userEvent.click(screen.getByRole('button', { name: 'Valider ma réponse' }));
    expect(screen.getByRole('status').textContent).toContain('Bonne réponse');
    expect(useCasinoStore.getState().balance).toBe(before + LEARNING_REWARDS['quiz-passed']);
    expect(screen.getByRole('status').textContent).toContain(
      `Vous gagnez ${LEARNING_REWARDS['quiz-passed']} jetons.`,
    );
    expect(screen.getByText('Quiz réussi')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 4, name: 'Petit quiz' })).toBeTruthy();
  });

  it('explique la bonne réponse après une erreur', async () => {
    renderCard(<ExhibitCard exhibit={archive} />);
    await userEvent.click(screen.getByRole('radio', { name: '2009' }));
    await userEvent.click(screen.getByRole('button', { name: 'Valider ma réponse' }));
    expect(screen.getByRole('status').textContent).toContain('la bonne réponse était « 2007 »');
    expect(useVisitStore.getState().stabilized).toEqual([]);
  });

  it('signale la fiction, ouvre le FALC par défaut et gère les favoris', async () => {
    useA11yStore.getState().update({ easyReadByDefault: true });
    const { container } = renderCard(<ExhibitCard exhibit={future} />);
    expect(screen.getByText('Imaginé')).toBeTruthy();
    expect(screen.getByText(/ce n’est pas un fait réel/)).toBeTruthy();
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Facile à lire');
    expect(useVisitStore.getState().stabilized).toEqual(['jardins']);
    expect(screen.queryByText('Quiz réussi')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Petit quiz' })).toBeNull();

    const favorite = screen.getByRole('button', { name: 'Favori' });
    await userEvent.click(favorite);
    expect(favorite.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/sans source réelle/)).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it('lit le cartel à voix haute quand l’audio est activé', async () => {
    const synth = { speak: vi.fn(), cancel: vi.fn() };
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(readonly text: string) {}
      },
    );
    useA11yStore.getState().update({ audio: true });
    renderCard(<ExhibitCard exhibit={archive} />);
    await userEvent.click(screen.getByRole('button', { name: 'Écouter le texte' }));
    expect(synth.speak).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Arrêter la lecture' }));
    expect(screen.getByRole('button', { name: 'Écouter le texte' })).toBeTruthy();
    await act(async () => {
      await userEvent.click(screen.getByRole('tab', { name: 'Histoire complète' }));
    });
    expect(synth.cancel).toHaveBeenCalled();
  });
});

describe('spokenText', () => {
  it.each([
    ['resume', 'Pourquoi c’est important'],
    ['histoire', archive.story],
    ['falc', archive.easyRead],
  ] as const)('onglet %s', (tab, expected) => {
    expect(spokenText(archive, tab)).toContain(expected);
  });
});
