// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { DEFAULT_SANDBOX, DRINK_LABELS, type SandboxConfig } from '../sandbox';
import { SandboxControls } from './SandboxControls';

function setup() {
  const onChange = vi.fn<(changes: Partial<SandboxConfig>) => void>();
  const view = render(<SandboxControls config={{ ...DEFAULT_SANDBOX }} onChange={onChange} />);
  return { onChange, view };
}

describe('SandboxControls', () => {
  afterEach(cleanup);

  it('est accessible et ne recharge pas la page à la validation', async () => {
    const { view } = setup();
    const form = view.container.querySelector('form');
    expect(form).not.toBeNull();
    expect(fireEvent.submit(form as HTMLFormElement)).toBe(false);
    const results = await axe(view.container);
    expect(results.violations).toEqual([]);
  });

  it('signale le changement de boisson', () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByLabelText(DRINK_LABELS.latte));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ drink: 'latte' }));
  });

  it('signale le titre saisi', () => {
    const { onChange } = setup();
    fireEvent.change(screen.getByLabelText('Titre de la modale'), { target: { value: 'Un café ?' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ title: 'Un café ?' }));
  });

  it('signale une option cochée', () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByLabelText('Mode indéterminé (durée inconnue)'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ indeterminate: true }));
  });
});
