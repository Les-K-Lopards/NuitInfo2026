import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import type { RoomScore } from '@mnemosyne/core/casino';
import { WheelExplanation } from './WheelExplanation';

const score = (roomId: RoomScore['roomId'], probability: number): RoomScore => ({
  roomId,
  affinity: 1.25,
  novelty: 0.5,
  score: 2,
  probability,
  topTags: [],
});

const scores = [score('espace', 0.6), score('numerique-ia', 0.4)];
const labels = { espace: 'Espace & Cosmos' };

describe('WheelExplanation', () => {
  it('replie le calcul par défaut et le déplie au clavier', async () => {
    const user = userEvent.setup();
    render(<WheelExplanation scores={scores} labels={labels} />);
    const toggle = screen.getByRole('button', { name: 'Pourquoi ces chances ?' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('table', { name: 'Détail du calcul' })).toBeVisible();

    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('détaille chaque salle, avec son identifiant si son nom manque', async () => {
    const user = userEvent.setup();
    const { container } = render(<WheelExplanation scores={scores} labels={labels} />);
    await user.click(screen.getByRole('button', { name: 'Pourquoi ces chances ?' }));
    const known = screen.getByRole('rowheader', { name: 'Espace & Cosmos' }).closest('tr');
    expect(known).not.toBeNull();
    expect(within(known as HTMLElement).getByText('1,25')).toBeInTheDocument();
    expect(within(known as HTMLElement).getByText('60 %')).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'numerique-ia' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
