import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { MuseumMap } from './MuseumMap';

it('situe le visiteur et son regard, dans la nef puis dans une salle', async () => {
  const page = render(<MuseumMap pose={{ x: 0, z: 8, yaw: 0 }} />);
  expect(
    screen.getByText('Votre position · Nef centrale, regard vers le fond du musée'),
  ).toBeInTheDocument();
  expect(screen.getByTestId('visitor')).toHaveAttribute('transform', 'translate(0 8) rotate(0)');
  expect(await axe(page.container)).toHaveNoViolations();
  page.rerender(<MuseumMap pose={{ x: -7, z: -11, yaw: -Math.PI / 2 }} />);
  expect(
    screen.getByText('Votre position · Espace & Cosmos, regard vers les salles 2, 4 et 6'),
  ).toBeInTheDocument();
  expect(screen.getByTestId('visitor')).toHaveAttribute(
    'transform',
    'translate(-7 -11) rotate(90)',
  );
});
