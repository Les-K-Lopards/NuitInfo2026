import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../../lib/axe';
import { A11ySettingsForm } from './A11ySettingsForm';
import { defaultA11yPreferences, MAX_TEXT_SCALE } from './preferences';

function setup(overrides = {}) {
  const onChange = vi.fn();
  const onReset = vi.fn();
  const view = render(
    <A11ySettingsForm
      preferences={{ ...defaultA11yPreferences(false), ...overrides }}
      onChange={onChange}
      onReset={onReset}
    />,
  );
  return { ...view, onChange, onReset };
}

describe('A11ySettingsForm', () => {
  it('est accessible et signale chaque bascule', async () => {
    const { container, onChange } = setup();
    await expectNoAxeViolations(container);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Contraste élevé' }));
    expect(onChange).toHaveBeenLastCalledWith({ highContrast: true });
    await userEvent.click(screen.getByLabelText('Lecture audio des cartels'));
    expect(onChange).toHaveBeenLastCalledWith({ audio: true });
  });

  it('agrandit et réduit le texte par paliers, dans les bornes', async () => {
    const { onChange, unmount } = setup({ textScale: 1.25 });
    expect(screen.getByText('125 %')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Agrandir/ }));
    expect(onChange).toHaveBeenLastCalledWith({ textScale: 1.5 });
    await userEvent.click(screen.getByRole('button', { name: /Réduire/ }));
    expect(onChange).toHaveBeenLastCalledWith({ textScale: 1.125 });
    unmount();

    setup({ textScale: MAX_TEXT_SCALE });
    expect(screen.getByRole('button', { name: /Agrandir/ }).hasAttribute('disabled')).toBe(true);
  });

  it('réinitialise et ne soumet jamais la page', async () => {
    const { onReset, container } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Revenir aux réglages par défaut' }));
    expect(onReset).toHaveBeenCalledOnce();
    const form = container.querySelector('form');
    const event = new Event('submit', { cancelable: true, bubbles: true });
    form?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
