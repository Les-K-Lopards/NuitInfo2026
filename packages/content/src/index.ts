import type { BluffCard, Exhibit, Exhibition, Room, Tour } from '@mnemosyne/core/museum';
import { z } from 'zod';
import bluffsData from '../data/bluffs.json' with { type: 'json' };
import exhibitionsData from '../data/exhibitions.json' with { type: 'json' };
import exhibitsData from '../data/exhibits.json' with { type: 'json' };
import roomsData from '../data/rooms.json' with { type: 'json' };
import toursData from '../data/tours.json' with { type: 'json' };
import {
  bluffCardSchema,
  exhibitSchema,
  exhibitionSchema,
  roomSchema,
  tourSchema,
} from './schemas';

export * from './schemas';

export const rooms: Room[] = z.array(roomSchema).parse(roomsData);
export const exhibits: Exhibit[] = z.array(exhibitSchema).parse(exhibitsData);
export const tours: Tour[] = z.array(tourSchema).parse(toursData);
export const exhibitions: Exhibition[] = z.array(exhibitionSchema).parse(exhibitionsData);
export const bluffs: BluffCard[] = z.array(bluffCardSchema).parse(bluffsData);

export function getExhibit(id: string): Exhibit | undefined {
  return exhibits.find((exhibit) => exhibit.id === id);
}

export function getRoom(id: string): Room | undefined {
  return rooms.find((room) => room.id === id);
}

/** Textes d'interface (data/copy/*.json) : branchés par le propriétaire du chargeur. */
export function getCopy(_name: string): Record<string, string> {
  return {};
}
