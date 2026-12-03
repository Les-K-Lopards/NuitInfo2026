import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import { useA11yStore } from '../store';
import AccessibilityPage from './AccessibilityPage';

afterEach(() => {
  useA11yStore.getState().reset();
});

describe('AccessibilityPage', () => {
  it('règle le musée et publie la déclaration d’accessibilité', async () => {
    const { container } = render(
      <MemoryRouter>
        <AccessibilityPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { level: 2, name: 'Déclaration d’accessibilité' }),
    ).toBeTruthy();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Contraste élevé' }));
    expect(useA11yStore.getState().highContrast).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Revenir aux réglages par défaut' }));
    expect(useA11yStore.getState().highContrast).toBe(false);
    await expectNoAxeViolations(container);
  });
});
