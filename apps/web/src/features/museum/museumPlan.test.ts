import { rooms } from '@mnemosyne/content';
import { describe, expect, it } from 'vitest';
import { planOfMuseum } from './museumPlan';

describe('planOfMuseum', () => {
  it('place les six salles sur trois rangées, de part et d’autre de la nef', () => {
    const plan = planOfMuseum(rooms);
    expect(plan.map(({ room, row, side }) => `${row}-${side}-${room.id}`)).toEqual([
      '1-left-societe-inclusion',
      '1-right-cabinet-curiosites',
      '2-left-espace',
      '2-right-numerique-ia',
      '3-left-sante-vivant',
      '3-right-climat-energie',
    ]);
    expect(plan.map(({ number }) => number)).toEqual([5, 6, 3, 4, 1, 2]);
  });

  it('ignore une galerie sans salle dans le contenu', () => {
    expect(planOfMuseum(rooms.filter((room) => room.id !== 'espace'))).toHaveLength(5);
  });
});
