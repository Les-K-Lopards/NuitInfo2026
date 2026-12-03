import { getRequestListener } from '@hono/node-server';
import { createApp, createDefaultDeps } from '../apps/api/src/app';

/** Adaptateur Vercel (fonction Node) : la même createApp() que le serveur Node. */
export function createVercelHandler(source: Readonly<Record<string, string | undefined>>) {
  return getRequestListener(createApp(createDefaultDeps(source)).fetch);
}

export default createVercelHandler(process.env);
