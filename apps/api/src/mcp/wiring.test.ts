import { createRng } from '@mnemosyne/core/shared';
import { describe, expect, it, vi } from 'vitest';

import { parseEnv } from '../env';
import { createMockLlm } from '../llm';
import { createMemoryStore } from '../store';
import { confirmationSecret, createMcpDeps, guestbookFromApp, museumFromContent, stderrLogger } from './wiring';

describe('wiring', () => {
  it('dérive un secret de confirmation stable des jetons, aléatoire sans jeton', () => {
    expect(confirmationSecret(['a=b'])).toBe(confirmationSecret(['a=b']));
    expect(confirmationSecret(['a=b'])).not.toBe(confirmationSecret(['a=c']));
    expect(confirmationSecret([])).not.toBe(confirmationSecret([]));
  });

  it('passe les propositions par la modération du livre d’or, marquées comme venant du MCP', async () => {
    const store = createMemoryStore(() => 0);
    const guestbook = guestbookFromApp({ store, llm: createMockLlm() });
    const saved = await guestbook.propose({ title: 'Titre', year: 2030, text: 'Un souvenir', pseudo: 'Lou' }, { clientId: 'jury' });
    expect(['pending', 'published', 'rejected']).toContain(saved.status);
    const listed = await guestbook.listPublished();
    expect(listed.some((memory) => memory.id === saved.id)).toBe(saved.status === 'published');
  });

  it('branche le vrai contenu et le vrai planificateur', () => {
    const results = museumFromContent.searchExhibits({});
    expect(results).toHaveLength(museumFromContent.exhibits.length);
    const tour = museumFromContent.planTour(
      {
        profile: { interests: {}, visited: [], audience: 'tous', needs: { easyRead: false, audio: false, reducedMotion: false } },
        minutes: 30,
      },
      createRng(7),
    );
    expect(Array.isArray(tour.exhibitIds)).toBe(true);
  });

  it('assemble des dépendances complètes depuis l’environnement', () => {
    const deps = createMcpDeps({
      env: parseEnv({ PUBLIC_SITE_URL: 'https://musee.example' }),
      store: createMemoryStore(),
      llm: createMockLlm(),
    });
    expect(deps.links.guestbook()).toBe('https://musee.example/livre-dor');
    expect(deps.rng().next()).toBeLessThan(1);
  });

  it('journalise une ligne JSON sur stderr, jamais sur stdout', () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    stderrLogger('test', { ok: true });
    expect(JSON.parse(String(write.mock.calls[0]?.[0]))).toMatchObject({ scope: 'mcp', event: 'test', ok: true });
    write.mockRestore();
  });
});
