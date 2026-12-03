import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { exhibits } from '@mnemosyne/content';
import { expect, it } from 'vitest';

it('décode le GLB livré et retrouve toutes les œuvres et les lieux de visite', async () => {
  const bytes = await readFile('apps/web/public/museum/musee.glb');
  expect(bytes.byteLength).toBeLessThanOrEqual(5_000_000);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  const ids: string[] = [];
  scene.traverse((node) => {
    const id: unknown = node.userData.exhibitId;
    if (typeof id === 'string') ids.push(id);
  });
  expect(ids.sort()).toEqual(exhibits.map(({ id }) => id).sort());
  for (const name of ['spawn', 'casino', 'cafe', 'Roulette', 'Espresso']) {
    expect(scene.getObjectByName(name)).toBeDefined();
  }
});
