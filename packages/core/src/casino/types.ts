import type { RoomId } from '../museum/types';

export interface ChipEvent {
  type: 'earn' | 'bet' | 'payout' | 'bonus';
  amount: number;
  reason: string;
  at: number;
}

/** La somme des probabilités d'une roue vaut 1. */
export interface WheelSegment {
  roomId: RoomId;
  probability: number;
  reason: string;
}
