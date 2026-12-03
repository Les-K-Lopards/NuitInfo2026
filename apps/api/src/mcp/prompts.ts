import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

const argsSchema = z.object({
  interets: z.string().trim().min(2).max(200).describe('Vos centres d’intérêt, séparés par des virgules (ex. « espace, climat »).'),
  duree: z.string().trim().max(10).optional().describe('Temps disponible, en minutes (ex. « 30 »). 30 par défaut.'),
  public: z.enum(['tous', 'enfants', 'experts']).optional().describe('Pour qui : tous, enfants ou experts.'),
  facile_a_lire: z.enum(['oui', 'non']).optional().describe('« oui » pour des textes FALC, faciles à lire et à comprendre.'),
});

function minutesFrom(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(value) ? Math.min(180, Math.max(10, value)) : 30;
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'visite_guidee',
    {
      title: 'Visite guidée de Mnémosyne',
      description: 'Prépare et raconte une visite guidée du musée, puis donne le lien qui l’ouvre sur le site.',
      argsSchema,
    },
    ({ interets, duree, public: audience, facile_a_lire: easyRead }) => {
      const minutes = minutesFrom(duree);
      const falc = easyRead === 'oui';
      const forWhom = audience ? ', public : ' + audience : '';
      const toolAudience = audience ? ', audience = « ' + audience + ' »' : '';
      const toolFalc = falc ? ', easy_read = true' : '';
      const storyFalc = falc ? ' avec la version FALC' : '';
      const text = [
        `Sois mon guide au musée Mnémosyne (2006→2046). Mes intérêts : ${interets}. J’ai ${minutes} minutes${forWhom}.`,
        `1. Appelle plan_guided_tour avec ces intérêts, duration_minutes = ${minutes}${toolAudience}${toolFalc}.`,
        `2. Pour chaque étape, appelle get_exhibit et raconte l’œuvre en trois phrases${storyFalc}.`,
        '3. Distingue toujours les faits réels (ère archive, sourcés) de la fiction (ère future).',
        '4. Termine par le lien /visite renvoyé par plan_guided_tour, pour que j’ouvre la visite sur le site.',
      ].join('\n');
      return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] };
    },
  );
}
