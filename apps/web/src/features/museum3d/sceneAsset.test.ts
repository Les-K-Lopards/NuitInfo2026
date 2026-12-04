import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Vector3, type Object3D } from 'three';
import { exhibits, getExhibit } from '@mnemosyne/content';
import { beforeAll, describe, expect, it } from 'vitest';
import { wingAt } from './layout';

/** Contrat de la scène Blender (docs/3d.md), vérifié sur le fichier réellement servi. */
const ASSET = 'apps/web/public/museum/musee.glb';
const MAX_BYTES = 5_000_000;

describe('scène 3D livrée (musee.glb)', () => {
  let bytes: Buffer;
  let scene: Object3D;
  const anchors = new Map<string, Vector3>();

  beforeAll(async () => {
    bytes = await readFile(ASSET);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    ({ scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, ''));
    scene.traverse((node) => {
      const id: unknown = node.userData.exhibitId;
      if (typeof id === 'string') anchors.set(id, node.getWorldPosition(new Vector3()));
    });
  });

  it('pèse au plus 5 Mo', () => {
    expect(bytes.byteLength).toBeLessThanOrEqual(MAX_BYTES);
  });

  it('expose exactement une ancre par œuvre du catalogue', () => {
    expect([...anchors.keys()].sort()).toEqual(exhibits.map(({ id }) => id).sort());
  });

  it('place chaque œuvre dans la galerie de sa salle', () => {
    const misplaced = [...anchors].filter(
      ([id, point]) => wingAt(point) !== getExhibit(id)?.roomId,
    );
    expect(misplaced.map(([id]) => id)).toEqual([]);
  });

  it('fait entrer le visiteur à hauteur d’yeux', () => {
    const spawn = scene.getObjectByName('spawn')?.getWorldPosition(new Vector3());
    expect(spawn?.y).toBeGreaterThan(1.4);
    expect(spawn?.y).toBeLessThan(1.9);
    expect(wingAt({ x: spawn?.x ?? Number.NaN, z: spawn?.z ?? Number.NaN })).toBeUndefined();
  });
});
