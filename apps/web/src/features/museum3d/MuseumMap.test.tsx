import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { MuseumMap } from './MuseumMap';

it('situe le visiteur dans la nef puis dans la salle où il se déplace', () => {
  const page = render(<MuseumMap position={{ x: 0, z: 8 }} />);
  expect(screen.getByText('Votre position · Nef centrale')).toBeInTheDocument();
  page.rerender(<MuseumMap position={{ x: -7, z: -11 }} />);
  expect(screen.getByText('Votre position · Espace & Cosmos')).toBeInTheDocument();
});
