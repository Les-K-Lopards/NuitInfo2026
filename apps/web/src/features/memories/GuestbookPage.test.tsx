import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../../lib/axe';
import { fetchMemories, messageOf, proposeMemory, type MemoryDraft, type PublicMemory } from './api';
import GuestbookPage from './pages/GuestbookPage';
import { routes } from './routes';

const published: PublicMemory = {
  id: 'm1',
  title: 'Le jardin sur le toit',
  year: 2031,
  text: 'Ma grand-mère a planté le premier potager partagé.',
  pseudo: 'Lou',
  createdAt: '2026-12-03T21:00:00.000Z',
  source: 'mcp',
};

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

function stubFetch(handler: (init?: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>((_input, init) => handler(init));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function loaderDialog() {
  return document.querySelector('[data-litha-coffee-loader]')?.shadowRoot?.querySelector('dialog') ?? null;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/livre-dor']}>
      <GuestbookPage />
    </MemoryRouter>,
  );
}

async function fillForm() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Titre du souvenir'), 'Un souvenir');
  await user.clear(screen.getByLabelText('Année du souvenir'));
  await user.type(screen.getByLabelText('Année du souvenir'), '2012');
  await user.type(screen.getByLabelText('Votre souvenir'), 'Le premier smartphone de ma mère.');
  await user.type(screen.getByLabelText('Pseudo'), 'Sam');
  await user.click(screen.getByRole('button', { name: 'Déposer mon souvenir' }));
}

describe('GuestbookPage', () => {
  it('affiche les souvenirs publiés en texte, sans violation d’accessibilité', async () => {
    const archive = { ...published, id: 'm0', title: 'Mon premier SMS', year: 2008, source: 'web' };
    stubFetch(() => json({ memories: [published, archive, { id: 'invalide' }] }));
    const view = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Livre d’or' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: published.title })).toBeInTheDocument();
    expect(screen.getByText('Souvenir du futur')).toBeInTheDocument();
    expect(screen.getByText(/déposé via un assistant IA/)).toBeInTheDocument();
    expect(screen.getByText('Souvenir réel')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    await expectNoAxeViolations(view.container);
  });

  it.each([
    ['vide', () => json({ memories: [] }), /Aucun souvenir/],
    ['en erreur', () => json({ error: { code: 'x', message: 'Panne du livre.' } }, 500), /Panne du livre/],
    ['injoignable', () => Promise.reject(new TypeError('offline')), /injoignable/],
  ])('gère une liste %s', async (_label, handler, expected) => {
    stubFetch(handler);
    renderPage();
    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it('dépose un souvenir publié, annonce le résultat et recharge la liste', async () => {
    let posted: unknown;
    const fetchMock = stubFetch((init) => {
      if (init?.method === 'POST') {
        posted = JSON.parse(String(init.body));
        return json({ id: 'm2', status: 'published', message: 'Merci ! Votre souvenir est publié.' }, 201);
      }
      return json({ memories: [] });
    });
    renderPage();
    await fillForm();
    expect(await screen.findByRole('status')).toHaveTextContent('Merci ! Votre souvenir est publié.');
    expect(posted).toEqual({ title: 'Un souvenir', year: 2012, text: 'Le premier smartphone de ma mère.', pseudo: 'Sam', website: '' });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(screen.getByLabelText('Titre du souvenir')).toHaveValue('');
  });

  it.each([
    ['rejeté', () => json({ status: 'rejected', message: 'Les liens ne sont pas acceptés.' }), 'Les liens ne sont pas acceptés.', 'Un souvenir'],
    ['en attente', () => json({ status: 'pending', message: 'Votre souvenir attend une relecture.' }, 201), 'attend une relecture', ''],
    ['refusé (429)', () => json({ error: { code: 'trop_de_requetes', message: 'Trop de requêtes.' } }, 429), 'Trop de requêtes.', 'Un souvenir'],
  ])('annonce un dépôt %s', async (_label, postHandler, expected, titleAfter) => {
    stubFetch((init) => (init?.method === 'POST' ? postHandler() : json({ memories: [] })));
    renderPage();
    await fillForm();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(expected));
    expect(screen.getByLabelText('Titre du souvenir')).toHaveValue(titleAfter);
  });

  it('ouvre le loader café quand la modération dépasse 400 ms, puis annonce le résultat', async () => {
    stubFetch((init) =>
      init?.method === 'POST'
        ? new Promise((resolve) => {
            setTimeout(() => resolve(new Response(JSON.stringify({ id: 'm3', status: 'published', message: 'Merci, c’est publié.' }), { status: 201 })), 700);
          })
        : json({ memories: [] }),
    );
    renderPage();
    await fillForm();
    await waitFor(() => expect(loaderDialog()?.hasAttribute('open')).toBe(true), { timeout: 1500 });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Merci, c’est publié.'), { timeout: 6000 });
    await waitFor(() => expect(loaderDialog()?.hasAttribute('open') ?? false).toBe(false), { timeout: 6000 });
    expect(screen.getByLabelText('Titre du souvenir')).toHaveValue('');
  }, 15000);
});

describe('api', () => {
  const draft: MemoryDraft = { title: 'Titre', year: 2030, text: 'Un texte assez long.', pseudo: 'Lou', website: '' };

  it('signale une panne réseau et une réponse illisible', async () => {
    const offline = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('offline')));
    await expect(proposeMemory(draft, offline)).rejects.toThrow('injoignable');
    const garbage = vi.fn<typeof fetch>(() => Promise.resolve(new Response('<html>', { status: 200 })));
    await expect(proposeMemory(draft, garbage)).rejects.toThrow('injoignable');
    expect(await fetchMemories(garbage)).toEqual([]);
  });

  it('donne un message pour toute erreur', () => {
    expect(messageOf(new Error('boum'))).toBe('boum');
    expect(messageOf('texte')).toBe('texte');
  });

  it('charge la page à la demande', async () => {
    const route = routes[0];
    expect(route?.path).toBe('livre-dor');
    const lazy = route?.lazy as (() => Promise<{ Component: unknown }>) | undefined;
    expect((await lazy?.())?.Component).toBe(GuestbookPage);
  });

  it('tolère un message absent', async () => {
    const ok = vi.fn<typeof fetch>(() => json({ status: 'published' }));
    expect(await proposeMemory(draft, ok)).toEqual({ status: 'published', message: '' });
  });
});
