import type { DetectiveTurn } from '@mnemosyne/core/detective';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { useCasinoStore, VIP_BONUS } from '../../casino/store';
import { localTurn } from '../api';
import ArgusPage, { VIP_REWARD } from './ArgusPage';

const HUMAN = ['euh une odeur de café froid mdr', 'bah mon chat dort sur le clavier', 'nooon jamais vu ce film', 'jsp, 23h peut etre??', 'ok', 'franchement aucune idée', 'du café. trop de café', 'bof'];
const AI = [
  "En tant qu'intelligence artificielle, je n'ai pas d'odorat — cependant, je peux décrire une odeur typique.",
  'Il est important de noter que je n’ai pas de bureau ; néanmoins, voici une description générique.',
  'Voici quelques éléments :\n- Un écran.\n- Un clavier.\n- Une lampe.',
  'En résumé, il est difficile de répondre précisément. N’hésitez pas à reformuler votre question !',
  'Globalement, cela dépend du contexte ; chaque situation mérite une analyse nuancée.',
];

const request = (turns: readonly DetectiveTurn[]) => Promise.resolve(localTurn(turns));

/** Horloge factice : un rythme humain irrégulier (~4 touches par seconde) plutôt que l'instantané de jsdom. */
const STEPS = [180, 320, 250, 410, 150, 600];
const clock = { t: 0, i: 0 };
const now = () => {
  clock.i += 1;
  clock.t += STEPS[clock.i % STEPS.length] ?? 250;
  return clock.t;
};

async function answer(text: string, { paste = false } = {}) {
  const box = screen.getByLabelText('Votre réponse');
  clock.t += 3000;
  if (paste) {
    fireEvent.paste(box, { clipboardData: { getData: () => text } });
  } else {
    for (const key of text) fireEvent.keyDown(box, { key });
    fireEvent.keyDown(box, { key: 'Backspace' });
  }
  fireEvent.change(box, { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }));
  });
}

async function begin() {
  const view = render(<ArgusPage request={request} now={now} today={() => new Date('2026-12-04T03:00:00Z')} />);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Entrer dans le bureau d’Argus' }));
  });
  return view;
}

describe('ArgusPage', () => {
  beforeEach(() => {
    useCasinoStore.setState({ vip: false, balance: 100, events: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('présente Argus, l’avertissement de confidentialité, et reste accessible', async () => {
    const { container } = render(<ArgusPage request={request} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Argus, le détective' })).toBeInTheDocument();
    expect(screen.getByText(/Rien n’est conservé/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Quitter l’interrogatoire' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('ouvre l’interrogatoire : question annoncée, jauge, bouton pour quitter', async () => {
    const { container } = await begin();
    expect(screen.getByRole('button', { name: 'Quitter l’interrogatoire' })).toBeInTheDocument();
    expect(screen.getByLabelText('Votre réponse')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent(/^Argus : Halte\./);
    expect(screen.getByRole('meter', { name: 'Soupçon d’Argus' })).toHaveAttribute('value', '0.5');
    expect(screen.getByLabelText(/aide technique/)).not.toBeChecked();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('ignore une réponse vide', async () => {
    await begin();
    await answer('   ');
    expect(screen.queryByText('Vous')).not.toBeInTheDocument();
  });

  it('reconnaît un humain, accorde le statut VIP et des jetons, une seule fois', async () => {
    const { container } = await begin();
    for (const text of HUMAN) {
      if (!screen.queryByLabelText('Votre réponse')) break;
      await answer(text);
    }
    expect(screen.getByRole('heading', { level: 2, name: /Verdict d’Argus : Humain/ })).toBeInTheDocument();
    expect(screen.getByText(/Statut VIP accordé/)).toBeInTheDocument();
    expect(useCasinoStore.getState().vip).toBe(true);
    expect(useCasinoStore.getState().balance).toBe(100 + VIP_BONUS + VIP_REWARD);
    expect(screen.queryByRole('button', { name: 'Quitter l’interrogatoire' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('démasque une IA qui colle ses réponses et exporte le procès-verbal', async () => {
    const createObjectURL = vi.fn(() => 'blob:pv');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await begin();
    for (const text of AI) await answer(text, { paste: true });
    expect(screen.getByRole('heading', { level: 2, name: /Verdict d’Argus : IA/ })).toHaveFocus();
    expect(screen.getByText('Ses limites, honnêtement')).toBeInTheDocument();
    expect(useCasinoStore.getState().vip).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Télécharger le procès-verbal/ }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:pv');
  });

  it('laisse partir à tout moment, puis recommencer', async () => {
    await begin();
    await answer('du café');
    fireEvent.click(screen.getByRole('button', { name: 'Quitter l’interrogatoire' }));
    expect(screen.getByText(/Sans rancune/)).toHaveFocus();
    expect(screen.queryByLabelText('Votre réponse')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Télécharger le procès-verbal/ })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Recommencer l’interrogatoire' }));
    });
    expect(screen.getByLabelText('Votre réponse')).toBeInTheDocument();
    expect(screen.queryByText('Vous')).not.toBeInTheDocument();
  });

  it('ignore une réplique arrivée après le départ du visiteur', async () => {
    const pending: { resolve?: (value: ReturnType<typeof localTurn>) => void } = {};
    const slow = () =>
      new Promise<ReturnType<typeof localTurn>>((r) => {
        pending.resolve = r;
      });
    render(<ArgusPage request={slow} />);
    fireEvent.click(screen.getByRole('button', { name: 'Entrer dans le bureau d’Argus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitter l’interrogatoire' }));
    await act(async () => {
      pending.resolve?.(localTurn([]));
    });
    expect(screen.queryByText('Argus')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Télécharger/ })).not.toBeInTheDocument();
  });
});
