import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { PAYOUT_TABLE, STAKES, type Stake } from '@mnemosyne/core/casino';
import { BetForm, stakeLabel } from './BetForm';

function renderForm(allowed: readonly Stake[]) {
  const onBet = vi.fn();
  const view = render(<BetForm allowed={allowed} onBet={onBet} />);
  return { onBet, ...view };
}

describe('BetForm', () => {
  it.each([
    [0, 'Mise 1, sûr à 55 % : gagne 1 jeton si vous avez raison, en perd 1 sinon'],
    [4, 'Mise 5, sûr à 95 % : gagne 6 jetons si vous avez raison, en perd 17 sinon'],
  ])('stakeLabel accorde « jeton » au gain (ligne %i)', (index, expected) => {
    expect(stakeLabel(PAYOUT_TABLE[index])).toBe(expected);
  });

  it('ne mise rien tant qu’aucun verdict n’est choisi, même si le formulaire est soumis', () => {
    const { onBet, container } = renderForm(STAKES);
    expect(screen.getByRole('button', { name: 'Les jeux sont faits' })).toBeDisabled();
    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form as HTMLFormElement);
    expect(onBet).not.toHaveBeenCalled();
  });

  it('au clavier : verdict puis mise, et seules les mises couvertes par le solde sont proposées', async () => {
    const user = userEvent.setup();
    const { onBet } = renderForm([1, 2]);
    expect(screen.getByRole('radio', { name: /^Mise 3/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /^Mise 1/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /^Bluff/ }));
    await user.click(screen.getByRole('radio', { name: /^Mise 2/ }));
    await user.click(screen.getByRole('button', { name: 'Les jeux sont faits' }));
    expect(onBet).toHaveBeenCalledWith('bluff', 2);
  });

  it('sans mise autorisée, la mise 1 reste cochée par défaut (entraînement)', async () => {
    const user = userEvent.setup();
    const { onBet, container } = renderForm([]);
    await user.click(screen.getByRole('radio', { name: /^Vrai/ }));
    await user.click(screen.getByRole('button', { name: 'Les jeux sont faits' }));
    expect(onBet).toHaveBeenCalledWith('vrai', 1);
    expect(await axe(container)).toHaveNoViolations();
  });
});
