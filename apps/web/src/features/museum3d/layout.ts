import { getRoom } from '@mnemosyne/content';
import type { RoomId } from '@mnemosyne/core/museum';
import type { Position } from './navigation';

/**
 * Plan du musée en mètres, repère glTF (Y vers le haut, entrée en +Z, fond de la nef en −Z).
 * C'est le contrat de la scène Blender (docs/3d.md) : la carte et les tests du GLB le lisent.
 */
export const GALLERY_WINGS: readonly { id: RoomId; x: number; z: number }[] = [
  { id: 'sante-vivant', x: -7.5, z: 0 },
  { id: 'climat-energie', x: 7.5, z: 0 },
  { id: 'espace', x: -7.5, z: -11 },
  { id: 'numerique-ia', x: 7.5, z: -11 },
  { id: 'societe-inclusion', x: -7.5, z: -22 },
  { id: 'cabinet-curiosites', x: 7.5, z: -22 },
];

/** Demi-dimensions d'une galerie (9 m × 10 m). */
export const WING_HALF_SIZE = { x: 4.5, z: 5 } as const;

/** Galerie qui contient la position, ou `undefined` dans la nef centrale. */
export function wingAt({ x, z }: Position): RoomId | undefined {
  return GALLERY_WINGS.find(
    (wing) => Math.abs(x - wing.x) <= WING_HALF_SIZE.x && Math.abs(z - wing.z) <= WING_HALF_SIZE.z,
  )?.id;
}

/** Nom du lieu où se trouve le visiteur : une salle ou la nef centrale. */
export function locationName(position: Position): string {
  const wing = wingAt(position);
  return (wing && getRoom(wing)?.title) ?? 'Nef centrale';
}
