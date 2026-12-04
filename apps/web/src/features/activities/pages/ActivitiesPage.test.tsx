import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import { ACTIVITIES } from '../activities';
import ActivitiesPage from './ActivitiesPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <ActivitiesPage />
    </MemoryRouter>,
  );
}

describe('ActivitiesPage', () => {
  it('présente les trois activités sans violation axe', async () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Activités' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(
      ACTIVITIES.map((activity) => activity.title),
    );
    await expectNoAxeViolations(container);
  });

  it.each(ACTIVITIES.map((activity) => [activity.action, activity.to] as const))(
    '« %s » mène à %s',
    (action, to) => {
      renderPage();
      expect(screen.getByRole('link', { name: action })).toHaveAttribute('href', to);
    },
  );

  it.each([
    ['Roue du Destin', '/casino/roue'],
    ['Vrai ou Bluff', '/casino/vrai-ou-bluff'],
    ['Cartes Chrono', '/casino/cartes'],
  ])('le jeu « %s » a son lien direct', (label, to) => {
    renderPage();
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', to);
  });
});
