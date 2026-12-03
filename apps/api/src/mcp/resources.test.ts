import type { Client } from '@modelcontextprotocol/client';
import { afterEach, describe, expect, it } from 'vitest';

import { connectClient, createTestApp, createTestDeps, SITE } from './test/fixtures';

let client: Client | undefined;

async function open(): Promise<Client> {
  client = await connectClient(createTestApp(createTestDeps()));
  return client;
}

afterEach(async () => {
  await client?.close();
  client = undefined;
});

function firstText(contents: ReadonlyArray<object>): string {
  const first = contents[0];
  return first && 'text' in first && typeof first.text === 'string' ? first.text : '';
}

describe('ressources mnemosyne://exhibits/{id}', () => {
  it('liste une ressource par œuvre', async () => {
    const { resources } = await (await open()).listResources();
    expect(resources.map((resource) => resource.uri)).toContain('mnemosyne://exhibits/jwst');
  });

  it('rend le cartel en Markdown avec la version FALC et les sources', async () => {
    const { contents } = await (await open()).readResource({ uri: 'mnemosyne://exhibits/jwst' });
    const text = firstText(contents);
    expect(text).toContain('# Le télescope James Webb (2021)');
    expect(text).toContain('## Version FALC');
    expect(text).toContain('[Source fiable](https://source.example/fiche)');
    expect(text).toContain(`${SITE}/oeuvres/jwst`);
  });

  it('signale la fiction et omet les sources absentes', async () => {
    const { contents } = await (await open()).readResource({ uri: 'mnemosyne://exhibits/ascenseur-orbital' });
    const text = firstText(contents);
    expect(text).toContain('fiction');
    expect(text).not.toContain('## Sources');
  });

  it('refuse une œuvre inconnue', async () => {
    await expect((await open()).readResource({ uri: 'mnemosyne://exhibits/inconnue' })).rejects.toThrow();
  });
});

describe('prompt visite_guidee', () => {
  it('est annoncé avec ses arguments', async () => {
    const { prompts } = await (await open()).listPrompts();
    const prompt = prompts.find((item) => item.name === 'visite_guidee');
    expect(prompt?.arguments?.map((argument) => argument.name)).toEqual(['interets', 'duree', 'public', 'facile_a_lire']);
  });

  it('guide l’IA vers plan_guided_tour avec les bons paramètres', async () => {
    const result = await (await open()).getPrompt({
      name: 'visite_guidee',
      arguments: { interets: 'espace, climat', duree: '45', public: 'enfants', facile_a_lire: 'oui' },
    });
    const content = result.messages[0]?.content;
    const text = content?.type === 'text' ? content.text : '';
    expect(text).toContain('duration_minutes = 45, audience = « enfants », easy_read = true');
    expect(text).toContain('version FALC');
  });

  it.each([
    [undefined, 'duration_minutes = 30.'],
    ['beaucoup', 'duration_minutes = 30.'],
    ['500', 'duration_minutes = 180.'],
  ])('borne la durée (%s)', async (duree, expected) => {
    const result = await (await open()).getPrompt({ name: 'visite_guidee', arguments: { interets: 'santé', ...(duree ? { duree } : {}) } });
    const content = result.messages[0]?.content;
    expect(content?.type === 'text' ? content.text : '').toContain(expected);
  });
});
