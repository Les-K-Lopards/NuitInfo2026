import { LEARNING_REWARDS } from '@mnemosyne/core/casino';
import { exhibitions, exhibits, rooms, tours } from '@mnemosyne/content';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import { useCasinoStore } from '../../casino/store';
import { useVisitStore } from '../visitStore';
import CreditsPage from './CreditsPage';
import ExhibitionPage from './ExhibitionPage';
import HallPage from './HallPage';
import RoomPage from './RoomPage';
import ProfilePage from './ProfilePage';
import RoomsPage from './RoomsPage';
import SearchPage, { queryFromParams } from './SearchPage';
import TimelinePage from './TimelinePage';
import ToursPage from './ToursPage';
import TourPage, { MAX_TOUR_STOPS, parseTourParams } from './TourPage';

const ROUTES = [
  { path: '/', element: <HallPage /> },
  { path: '/salles', element: <RoomsPage /> },
  { path: '/salles/:roomId', element: <RoomPage /> },
  { path: '/frise', element: <TimelinePage /> },
  { path: '/visites', element: <ToursPage /> },
  { path: '/visite', element: <TourPage /> },
  { path: '/expositions/:id', element: <ExhibitionPage /> },
  { path: '/recherche', element: <SearchPage /> },
  { path: '/credits', element: <CreditsPage /> },
  { path: '/profil', element: <ProfilePage /> },
  { path: '*', element: <p>Ailleurs</p> },
];

function renderAt(path: string) {
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}

const firstExhibit = exhibits[0];
const secondExhibit = exhibits[1];
if (firstExhibit === undefined || secondExhibit === undefined) {
  throw new Error('Le contenu doit compter au moins deux œuvres');
}

afterEach(() => {
  useVisitStore.getState().reset();
});

describe('pages du musée sans violation axe', () => {
  it.each([
    ['/', 'Le musée des réussites de l’humanité, de 2006 à 2046'],
    ['/salles', 'Le musée'],
    [
      `/salles/${firstExhibit.roomId}`,
      rooms.find((room) => room.id === firstExhibit.roomId)?.title ?? '',
    ],
    ['/frise', 'Frise chronologique'],
    ['/visites', 'Visites guidées'],
    [`/expositions/${exhibitions[0]?.id ?? ''}`, exhibitions[0]?.title ?? ''],
    ['/recherche', 'Rechercher une œuvre'],
    ['/credits', 'Crédits'],
  ])('%s', async (path, title) => {
    const { container } = renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    await expectNoAxeViolations(container);
  });
});

describe('HallPage', () => {
  it('mène à la visite 3D, aux salles et place les six salles sur le plan', () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Entrer dans le musée en 3D' })).toHaveAttribute(
      'href',
      '/visite-3d',
    );
    expect(screen.getByRole('link', { name: 'Voir les six salles' })).toHaveAttribute(
      'href',
      '/salles',
    );
    const plan = screen.getByRole('region', { name: 'Plan du musée' });
    const links = within(plan).getAllByRole('link');
    expect(links).toHaveLength(rooms.length + 1);
    expect(links[0]).toHaveAttribute('href', '/salles/societe-inclusion');
    expect(within(plan).getByRole('link', { name: 'Nef centrale : visite en 3D' })).toHaveAttribute(
      'href',
      '/visite-3d',
    );
    expect(screen.getByRole('region', { name: 'Activités' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Toutes les activités' })).toHaveAttribute(
      'href',
      '/activites',
    );
  });

  it('compte les réussites réelles et les souvenirs imaginés depuis le contenu', () => {
    renderAt('/');
    const archives = exhibits.filter((exhibit) => exhibit.era === 'archive').length;
    expect(screen.getByText(new RegExp(`^${archives} réussites réelles`))).toBeTruthy();
  });
});

describe('RoomsPage', () => {
  it('présente les salles en panneaux colorés, puis les autres façons de visiter', () => {
    renderAt('/salles');
    const real = exhibits.filter((exhibit) => exhibit.era === 'archive').length;
    expect(screen.getByText(/réussites réelles et sourcées/).textContent).toContain(
      `${real} réussites réelles`,
    );
    const panels = screen.getByRole('region', { name: `Les ${rooms.length} salles` });
    for (const [index, room] of rooms.entries()) {
      const link = within(panels).getByRole('link', { name: room.title });
      expect(link.getAttribute('href')).toBe(`/salles/${room.id}`);
      const panel = link.closest('li');
      expect(panel?.getAttribute('data-room')).toBe(room.id);
      expect(panel?.textContent).toContain(`Salle ${index + 1}`);
    }
    const others = screen.getByRole('region', { name: 'Autres façons de visiter' });
    expect(
      within(others)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/visite-3d', '/frise', '/visites', '/recherche']);
  });
});

describe('RoomPage et ExhibitionPage', () => {
  it.each([
    ['/salles/inconnue', 'Salle introuvable'],
    ['/expositions/inconnue', 'Exposition introuvable'],
  ])('%s → %s', (path, title) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
  });

  it('liste les œuvres de la salle avec un lien vers leur cartel', () => {
    renderAt(`/salles/${firstExhibit.roomId}`);
    expect(screen.getByRole('link', { name: firstExhibit.title }).getAttribute('href')).toBe(
      `/oeuvres/${firstExhibit.id}`,
    );
    const crumbs = screen.getByRole('navigation', { name: 'Fil d’Ariane' });
    expect(within(crumbs).getByRole('link', { name: 'Le musée' }).getAttribute('href')).toBe(
      '/salles',
    );
    const works = screen.getByRole('region', { name: 'Les œuvres de la salle' });
    const count = exhibits.filter((exhibit) => exhibit.roomId === firstExhibit.roomId).length;
    expect(within(works).getAllByRole('heading', { level: 3 })).toHaveLength(count);
  });

  const firstRoom = rooms[0];
  const lastRoom = rooms.at(-1);
  it.each([
    [firstRoom?.id, undefined, rooms[1]?.title],
    [lastRoom?.id, rooms.at(-2)?.title, undefined],
  ])('salle %s : liens vers la salle précédente et la suivante', (roomId, previous, next) => {
    renderAt(`/salles/${roomId ?? ''}`);
    const nav = screen.getByRole('navigation', { name: 'Autres salles' });
    const names = within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(names).toEqual(
      [
        previous === undefined ? undefined : `← Salle précédente : ${previous}`,
        next === undefined ? undefined : `Salle suivante : ${next} →`,
      ].filter(Boolean),
    );
  });

  it('marque les œuvres déjà vues', () => {
    useVisitStore.getState().markVisited(firstExhibit.id);
    renderAt(`/salles/${firstExhibit.roomId}`);
    expect(screen.getAllByText('Déjà vue')).toHaveLength(1);
  });
});

describe('TimelinePage', () => {
  it('sépare les archives des souvenirs du futur', () => {
    renderAt('/frise');
    const archive = screen.getByRole('region', { name: /Le passé réel/ });
    const future = screen.getByRole('region', { name: /Le futur imaginé/ });
    for (const exhibit of exhibits) {
      const section = exhibit.era === 'archive' ? archive : future;
      expect(within(section).getByRole('link', { name: exhibit.title })).toBeTruthy();
      expect(
        within(section).getByRole('heading', { level: 3, name: String(exhibit.year) }),
      ).toBeTruthy();
    }
  });
});

describe('ToursPage et TourPage', () => {
  it('lance une visite guidée par un lien profond', () => {
    renderAt('/visites');
    const [start] = screen.getAllByRole('link', { name: 'Commencer la visite' });
    expect(start?.getAttribute('href')).toContain('/visite?ids=');
    expect(tours.length).toBeGreaterThan(0);
  });

  it('guide pas à pas et transmet la visite à la 3D', async () => {
    const balance = useCasinoStore.getState().balance;
    const { container } = renderAt(
      `/visite?ids=${firstExhibit.id},inconnue,${secondExhibit.id}&titre=Ma%20soirée`,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Ma soirée' })).toBeTruthy();
    expect(useCasinoStore.getState().tourIds).toEqual([firstExhibit.id, secondExhibit.id]);
    expect(screen.getAllByRole('status').map((node) => node.textContent)).toContain(
      `Étape 1 sur 2 : ${firstExhibit.title}`,
    );
    expect(screen.getByRole('button', { name: /Œuvre précédente/ }).hasAttribute('disabled')).toBe(
      true,
    );
    await expectNoAxeViolations(container);

    await userEvent.click(screen.getByRole('button', { name: /Œuvre suivante/ }));
    expect(screen.getByRole('heading', { level: 2, name: secondExhibit.title })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Terminer la visite/ })).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: /Œuvre précédente/ }));
    await userEvent.click(screen.getByRole('button', { name: new RegExp(secondExhibit.title) }));
    expect(screen.getAllByRole('status').map((node) => node.textContent)).toContain(
      `Étape 2 sur 2 : ${secondExhibit.title}`,
    );
    expect(useCasinoStore.getState().balance).toBeGreaterThanOrEqual(
      balance + LEARNING_REWARDS['tour-completed'],
    );
  });

  it('explique une visite vide', () => {
    renderAt('/visite?ids=x,y');
    expect(screen.getByRole('heading', { level: 1, name: 'Ma visite' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Choisir une visite guidée' })).toBeTruthy();
  });

  it('borne les paramètres non fiables', () => {
    const many = Array.from({ length: 50 }, (_, i) => `o${i}`).join(',');
    const parsed = parseTourParams(
      new URLSearchParams({ ids: ` a , ,${many}`, titre: 'x'.repeat(200) }),
    );
    expect(parsed.ids).toHaveLength(MAX_TOUR_STOPS);
    expect(parsed.ids[0]).toBe('a');
    expect(parsed.title).toHaveLength(80);
    expect(parseTourParams(new URLSearchParams()).title).toBe('Ma visite');
  });
});

describe('SearchPage', () => {
  it('filtre par mots-clés et par époque, en gardant la requête dans l’URL', async () => {
    const { router } = renderAt('/recherche');
    expect(screen.getByRole('status').textContent).toBe(`${exhibits.length} œuvres trouvées.`);

    await userEvent.type(screen.getByLabelText('Mots-clés'), 'zzzz');
    expect(screen.getByRole('status').textContent).toBe('aucune œuvre trouvée pour l’instant.');
    expect(router.state.location.search).toBe('?q=zzzz');

    await userEvent.clear(screen.getByLabelText('Mots-clés'));
    await userEvent.selectOptions(screen.getByLabelText('Époque'), 'future');
    const futureCount = exhibits.filter((exhibit) => exhibit.era === 'future').length;
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(futureCount);
    await userEvent.selectOptions(screen.getByLabelText('Salle'), firstExhibit.roomId);
    expect(router.state.location.search).toContain(`salle=${firstExhibit.roomId}`);
  });

  it('ignore les filtres inconnus', () => {
    expect(queryFromParams(new URLSearchParams('q=robot&salle=cave&ere=jurassique'))).toEqual({
      text: 'robot',
      roomId: undefined,
      era: undefined,
    });
  });
});

describe('CreditsPage', () => {
  it('liste les licences et les sources dans de nouveaux onglets sûrs', () => {
    renderAt('/credits');
    const links = screen.getAllByRole('link', { name: /nouvel onglet/ });
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });
});

describe('ProfilePage', () => {
  it('affiche l’indice de mémoire, les favorites et efface le parcours', async () => {
    useVisitStore.getState().reset();
    useVisitStore.getState().toggleFavorite(firstExhibit.id);
    useVisitStore.getState().markVisited(secondExhibit.id);
    const { container } = renderAt('/profil');
    expect(screen.getByRole('heading', { level: 1, name: 'Mon profil de visiteur' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: firstExhibit.title })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: secondExhibit.title })).toBeTruthy();
    await expectNoAxeViolations(container);

    await userEvent.click(screen.getByRole('button', { name: 'Effacer mon parcours' }));
    expect(screen.getByText('Aucune favorite pour le moment.', { exact: false })).toBeTruthy();
    expect(screen.getByText('Vous n’avez encore ouvert aucune œuvre.')).toBeTruthy();
  });
});
