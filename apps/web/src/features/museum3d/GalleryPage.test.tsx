import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { exhibits } from '@mnemosyne/content';
import { useCasinoStore } from '../casino/store';
import { Component } from './GalleryPage';
import { mountGallery } from './gallery';

const loader = vi.hoisted(() => ({
  open: vi.fn(), setProgress: vi.fn(), complete: vi.fn(() => Promise.resolve()), close: vi.fn(),
}));
vi.mock('../cafe/useCoffeeLoader', () => ({ useCoffeeLoader: () => loader }));

vi.mock('./gallery', () => ({ mountGallery: vi.fn() }));

it('affiche le cartel, déplace la caméra et libère la scène', async () => {
  const exhibit = exhibits[0]!;
  const second = exhibits[1]!;
  useCasinoStore.getState().setTour([second.id, exhibit.id]);
  const controller = { focus: vi.fn(), move: vi.fn(() => true), dispose: vi.fn() };
  vi.mocked(mountGallery).mockImplementationOnce((_canvas, events) => {
    events.onProgress(60);
    events.onReady([exhibit.id, second.id]);
    return controller;
  });
  const page = render(
    <MemoryRouter>
      <Component />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Commencer la visite de la Roue' }));
  expect(controller.focus).toHaveBeenLastCalledWith(second.id);
  fireEvent.click(screen.getByRole('button', { name: 'Œuvre suivante du parcours' }));
  expect(screen.getByRole('button', { name: 'Œuvre suivante du parcours' })).toBeDisabled();
  expect(loader.open).toHaveBeenCalled();
  expect(loader.setProgress).toHaveBeenCalledWith(60);
  expect(loader.complete).toHaveBeenCalled();
  expect(controller.focus).toHaveBeenCalledWith(exhibit.id);
  expect(screen.getByRole('heading', { name: exhibit.title })).toBeVisible();
  fireEvent.keyDown(screen.getByLabelText('Galeries du musée'), { key: 'w' });
  expect(controller.move).toHaveBeenCalledWith('w');
  page.unmount();
  useCasinoStore.getState().setTour([]);
  expect(loader.close).toHaveBeenCalled();
  expect(controller.dispose).toHaveBeenCalledOnce();
});

it('propose les salles en 2D quand WebGL échoue', async () => {
  vi.mocked(mountGallery).mockImplementationOnce(() => {
    throw new Error('WebGL indisponible');
  });
  render(
    <MemoryRouter>
      <Component />
    </MemoryRouter>,
  );
  expect(await screen.findByRole('status')).toHaveTextContent('indisponible');
});
