import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { useCasinoStore } from '../store';
import { restoreCasinoData } from '../storeData';
import { AvatarIcon, AvatarPicker } from './AvatarPicker';

describe('AvatarPicker', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('propose le jeton par défaut, puis la carte ou le dé', async () => {
    render(
      <>
        <AvatarIcon />
        <AvatarPicker />
      </>,
    );
    expect(screen.getByRole('radio', { name: /Le Jeton/ })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /Le Dé/ }));
    expect(useCasinoStore.getState().avatar).toBe('de');
    expect(screen.getAllByText('🎲', { exact: false }).length).toBeGreaterThan(1);
  });

  it('écarte un avatar inconnu à la relecture', () => {
    expect(restoreCasinoData({ avatar: 'roulette-russe' }).avatar).toBe('jeton');
    expect(restoreCasinoData({ avatar: 'carte' }).avatar).toBe('carte');
  });

  it('n’a aucune violation d’accessibilité détectable', async () => {
    const { container } = render(<AvatarPicker />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
