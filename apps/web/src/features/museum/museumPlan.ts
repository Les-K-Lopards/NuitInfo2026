import type { Room } from '@mnemosyne/core/museum';
import { GALLERY_WINGS } from '../museum3d/layout';

export interface PlanRoom {
  room: Room;
  /** Numéro de la salle, comme sur le plan de la visite 3D et la page « Le musée ». */
  number: number;
  /** Rangée du plan, à partir de 1 : le fond du musée en haut, l'entrée en bas. */
  row: number;
  side: 'left' | 'right';
}

/**
 * Salles placées comme dans le bâtiment de la visite 3D (galeries à gauche et à droite de la nef),
 * dans l'ordre de lecture du plan : rangée par rangée, de gauche à droite.
 */
export function planOfMuseum(rooms: readonly Room[]): PlanRoom[] {
  const depths = [...new Set(GALLERY_WINGS.map((wing) => wing.z))].sort((a, b) => a - b);
  return GALLERY_WINGS.flatMap((wing): PlanRoom[] => {
    const index = rooms.findIndex((candidate) => candidate.id === wing.id);
    const room = rooms[index];
    if (room === undefined) {
      return [];
    }
    const side = wing.x < 0 ? 'left' : 'right';
    return [{ room, number: index + 1, row: depths.indexOf(wing.z) + 1, side }];
  }).sort((a, b) => a.row - b.row || Number(a.side === 'right') - Number(b.side === 'right'));
}
