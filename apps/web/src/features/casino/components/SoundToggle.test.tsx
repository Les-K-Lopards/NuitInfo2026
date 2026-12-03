import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCasinoStore } from '../store';
import { SoundToggle } from './SoundToggle';

describe('SoundToggle', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('est coupé par défaut et bascule au clavier', async () => {
    render(<SoundToggle />);
    const toggle = screen.getByRole('button', { name: 'Sons du casino' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    toggle.focus();
    await userEvent.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(useCasinoStore.getState().sound).toBe(true);
  });
});
