import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeAll, expect, it, vi } from 'vitest';
import { exhibits } from '@mnemosyne/content';
import { useCasinoStore } from '../casino/store';
import { Component } from './GalleryPage';
import { mountGallery } from './gallery';

const loader = vi.hoisted(() => ({
  open: vi.fn(),
  setProgress: vi.fn(),
  complete: vi.fn(() => Promise.resolve()),
  close: vi.fn(),
}));
vi.mock('../cafe/useCoffeeLoader', () => ({ useCoffeeLoader: () => loader }));

vi.mock('./gallery', () => ({ mountGallery: vi.fn() }));

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: vi.fn(),
  });
});

function controller() {
  return {
    focus: vi.fn(),
    press: vi.fn(),
    release: vi.fn(),
    releaseAll: vi.fn(),
    step: vi.fn(),
    dispose: vi.fn(),
  };
}

function renderGallery() {
  return render(
    <MemoryRouter>
      <Component />
    </MemoryRouter>,
  );
}

it('affiche le cartel, place le visiteur devant l’œuvre et libère la scène', async () => {
  const exhibit = exhibits[0]!;
  const second = exhibits[1]!;
  useCasinoStore.getState().setTour([second.id, exhibit.id]);
  const gallery = controller();
  vi.mocked(mountGallery).mockImplementationOnce((_canvas, events) => {
    events.onProgress(60);
    events.onReady([exhibit.id, second.id]);
    return gallery;
  });
  const page = renderGallery();
  fireEvent.click(await screen.findByRole('button', { name: 'Commencer la visite de la Roue' }));
  expect(gallery.focus).toHaveBeenLastCalledWith(second.id);
  fireEvent.click(screen.getByRole('button', { name: 'Œuvre suivante du parcours' }));
  expect(screen.getByRole('button', { name: 'Œuvre suivante du parcours' })).toBeDisabled();
  expect(loader.open).toHaveBeenCalled();
  expect(loader.setProgress).toHaveBeenCalledWith(60);
  expect(loader.complete).toHaveBeenCalled();
  expect(gallery.focus).toHaveBeenCalledWith(exhibit.id);
  expect(screen.getByRole('heading', { name: exhibit.title })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: second.title }));
  expect(screen.getByRole('button', { name: second.title })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  page.unmount();
  useCasinoStore.getState().setTour([]);
  expect(loader.close).toHaveBeenCalled();
  expect(gallery.dispose).toHaveBeenCalledOnce();
});

it('suit la pose et le choix d’une œuvre dans la scène', async () => {
  const exhibit = exhibits[0]!;
  let events: Parameters<typeof mountGallery>[1] | undefined;
  vi.mocked(mountGallery).mockImplementationOnce((_canvas, received) => {
    events = received;
    return controller();
  });
  renderGallery();
  await vi.waitFor(() => expect(events).toBeDefined());
  act(() => {
    events?.onPosition({ x: -7, z: -11, yaw: Math.PI / 2 });
    events?.onSelect(exhibit.id);
  });
  expect(
    screen.getByText('Votre position · Espace & Cosmos, regard vers les salles 1, 3 et 5'),
  ).toBeInTheDocument();
  expect(screen.getByText('Vous êtes dans : Espace & Cosmos')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: exhibit.title })).toBeVisible();
});

it('déplace au clavier, hors raccourcis, et relâche les touches en quittant la scène', async () => {
  const gallery = controller();
  vi.mocked(mountGallery).mockImplementationOnce(() => gallery);
  renderGallery();
  const scene = screen.getByLabelText('Galeries du musée');
  await vi.waitFor(() => expect(mountGallery).toHaveBeenCalled());
  expect(fireEvent.keyDown(scene, { key: 'z' })).toBe(false);
  expect(fireEvent.keyDown(scene, { key: 'ArrowLeft' })).toBe(false);
  expect(fireEvent.keyDown(scene, { key: 'Tab' })).toBe(true);
  expect(fireEvent.keyDown(scene, { key: 'd', ctrlKey: true })).toBe(true);
  fireEvent.keyUp(scene, { key: 'z' });
  fireEvent.keyUp(scene, { key: 'Enter' });
  fireEvent.blur(scene);
  expect(gallery.press.mock.calls).toEqual([['forward'], ['turnLeft']]);
  expect(gallery.release.mock.calls).toEqual([['forward'], ['turnLeft']]);
});

it('fait avancer en continu au maintien d’un bouton et d’un pas au clavier', async () => {
  const gallery = controller();
  vi.mocked(mountGallery).mockImplementationOnce(() => gallery);
  renderGallery();
  await vi.waitFor(() => expect(mountGallery).toHaveBeenCalled());
  const forward = screen.getByRole('button', { name: 'Avancer' });
  const turn = screen.getByRole('button', { name: 'Tourner à droite' });
  fireEvent.pointerDown(forward, { button: 2 });
  fireEvent.pointerDown(forward, { button: 0, pointerId: 3 });
  fireEvent.pointerUp(forward);
  fireEvent.click(forward, { detail: 1 });
  fireEvent.pointerDown(turn, { button: 0 });
  fireEvent.pointerCancel(turn);
  fireEvent.click(turn);
  fireEvent.contextMenu(turn);
  expect(gallery.press.mock.calls).toEqual([['forward'], ['turnRight']]);
  expect(gallery.release.mock.calls).toEqual([['forward'], ['turnRight']]);
  expect(gallery.step.mock.calls).toEqual([['turnRight']]);
  expect(screen.getByRole('group', { name: 'Se déplacer' })).toBeInTheDocument();
});

it('propose les salles en 2D quand WebGL échoue', async () => {
  vi.mocked(mountGallery).mockImplementationOnce(() => {
    throw new Error('WebGL indisponible');
  });
  renderGallery();
  const notice = await screen.findByText(/La galerie 3D est indisponible/);
  expect(notice).toHaveAttribute('role', 'status');
  expect(screen.queryByLabelText('Galeries du musée')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'version 2D du musée' })).toHaveAttribute(
    'href',
    '/salles',
  );
});
