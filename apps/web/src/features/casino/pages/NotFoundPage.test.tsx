import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import NotFoundPage, { LANDING_ROTATION } from './NotFoundPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <NotFoundPage />
    </MemoryRouter>,
  );
}

describe('NotFoundPage', () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
  });

  it('fait tourner la roulette jusqu’au 404, puis l’annonce', () => {
    document.documentElement.dataset.motion = 'full';
    renderPage();
    const rotor = screen.getByTestId('wheel-rotor');
    expect(rotor).toHaveStyle({ transform: `rotate(${LANDING_ROTATION}deg)` });
    expect(screen.getByRole('status')).toHaveTextContent('Les jeux sont faits');
    // jsdom n'a pas d'AnimationEvent : React y écoute la variante préfixée de « animationend ».
    fireEvent(rotor, new Event('webkitAnimationEnd', { bubbles: true }));
    expect(screen.getByRole('status')).toHaveTextContent('La bille s’arrête sur le 404');
  });

  it('sous mouvement réduit, donne le résultat immédiatement', () => {
    document.documentElement.dataset.motion = 'reduce';
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('404');
    expect(screen.getByRole('link', { name: 'Retour au hall du musée' })).toHaveAttribute('href', '/');
  });

  it('atterrit au milieu de la case 404 (premier quart de la roue)', () => {
    const landing = 360 - (LANDING_ROTATION % 360);
    expect(landing).toBe(45);
  });

  it('n’a aucune violation d’accessibilité détectable', async () => {
    const { container } = renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
