import { serve } from '@hono/node-server';
import { createApp, createDefaultDeps } from './app';

const port = Number(process.env.API_PORT ?? process.env.PORT ?? 8787);

serve({ fetch: createApp(createDefaultDeps(process.env)).fetch, port }, (info) => {
  process.stdout.write(`API Mnémosyne prête sur le port ${info.port}\n`);
});
