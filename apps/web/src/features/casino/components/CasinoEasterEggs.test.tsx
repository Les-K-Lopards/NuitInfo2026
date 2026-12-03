import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { createRng } from '@mnemosyne/core/shared';
import { SECRET_BONUS } from '../easterEggs';
import { STARTING_BALANCE, useCasinoStore } from '../store';
import { CasinoEasterEggs, winMessage } from './CasinoEasterEggs';

const KONAMI = '{ArrowUp}{ArrowUp}{ArrowDown}{ArrowDown}{ArrowLeft}{ArrowRight}{ArrowLeft}{ArrowRight}ba';

function renderEggs() {
  return render(
    <MemoryRouter>
      <input aria-label="Recherche" />
      <button type="button">Origine</button>
      <CasinoEasterEggs rng={createRng(4)} />
    </MemoryRouter>,
  );
}

describe('CasinoEasterEggs', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  afterEach(() => {
    delete document.documentElement.dataset.motion;
    vi.restoreAllMocks();
  });

  it('code Konami : pluie de jetons, bonus unique, fermeture au clavier', async () => {
    document.documentElement.dataset.motion = 'full';
    const { container } = renderEggs();
    await userEvent.keyboard(KONAMI);
    expect(screen.getByText('JACKPOT !')).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(20);
    expect(screen.getByRole('status')).toHaveTextContent(`+${SECRET_BONUS.konami} jetons`);
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE + SECRET_BONUS.konami);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('JACKPOT !')).not.toBeInTheDocument();
    await userEvent.keyboard(KONAMI);
    expect(screen.getByRole('status')).toHaveTextContent('déjà en poche (essai n° 2)');
  });

  it('777 : message de chance et lien vers la Roue, sans pluie sous mouvement réduit', async () => {
    document.documentElement.dataset.motion = 'reduce';
    renderEggs();
    await userEvent.keyboard('777');
    expect(screen.getByText('7 7 7')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tenter la Roue du Destin' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByText('7 7 7')).not.toBeInTheDocument();
  });

  it('ne réagit pas à la frappe dans un champ', async () => {
    renderEggs();
    await userEvent.click(screen.getByRole('textbox', { name: 'Recherche' }));
    await userEvent.keyboard('777');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('formule des messages toujours différents quand le bonus est déjà pris', () => {
    expect(winMessage({ code: 'triple-sept', bonus: 0, attempt: 2 })).toBe('Triple sept ! Toujours aussi chanceux (essai n° 2).');
  });

  it('fonctionne en AZERTY (touche 7 sans Maj = « è ») et ignore les touches maintenues', async () => {
    renderEggs();
    for (let i = 0; i < 3; i += 1) {
      fireEvent.keyDown(window, { key: 'è', code: 'Digit7' });
    }
    expect(screen.getByText('7 7 7')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    fireEvent.keyDown(window, { key: '7', code: 'Digit7' });
    fireEvent.keyDown(window, { key: '7', code: 'Digit7', repeat: true });
    fireEvent.keyDown(window, { key: '7', code: 'Digit7', ctrlKey: true });
    expect(screen.queryByText('7 7 7')).not.toBeInTheDocument();
  });

  it('se désactive depuis le réglage (raccourcis à touche simple, WCAG 2.1.4)', async () => {
    useCasinoStore.getState().toggleSecretCodes();
    renderEggs();
    await userEvent.keyboard('777');
    expect(screen.queryByText('7 7 7')).not.toBeInTheDocument();
  });

  it('donne le focus à « Fermer » puis le rend à l’élément d’origine', async () => {
    renderEggs();
    const origin = screen.getByRole('button', { name: 'Origine' });
    origin.focus();
    await userEvent.keyboard('777');
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(origin).toHaveFocus();
  });

  it('n’a aucune violation d’accessibilité détectable une fois déclenché', async () => {
    const { container } = renderEggs();
    await userEvent.keyboard('777');
    expect(await axe(container)).toHaveNoViolations();
  });
});
