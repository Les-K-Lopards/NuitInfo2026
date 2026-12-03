import type { ChipEvent } from '@mnemosyne/core/casino';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Jetons fictifs, jamais achetables. */
export const STARTING_BALANCE = 100;
const MAX_EVENTS = 50;

interface CasinoState {
  balance: number;
  events: ChipEvent[];
  vip: boolean;
  tourIds: string[];
  earn(amount: number, reason: string): void;
  /** Renvoie false si le solde est insuffisant ou le montant invalide. */
  bet(amount: number, reason: string): boolean;
  payout(amount: number, reason: string): void;
  grantVip(): void;
  setTour(ids: string[]): void;
}

const isValidAmount = (amount: number) => Number.isInteger(amount) && amount > 0;

export const useCasinoStore = create<CasinoState>()(
  persist(
    (set, get) => {
      const record = (type: ChipEvent['type'], amount: number, reason: string) => {
        const delta = type === 'bet' ? -amount : amount;
        set((state) => ({
          balance: Math.max(0, state.balance + delta),
          events: [...state.events, { type, amount, reason, at: Date.now() }].slice(-MAX_EVENTS),
        }));
      };
      return {
        balance: STARTING_BALANCE,
        events: [],
        vip: false,
        tourIds: [],
        earn: (amount, reason) => {
          if (isValidAmount(amount)) record('earn', amount, reason);
        },
        bet: (amount, reason) => {
          if (!isValidAmount(amount) || amount > get().balance) return false;
          record('bet', amount, reason);
          return true;
        },
        payout: (amount, reason) => {
          if (isValidAmount(amount)) record('payout', amount, reason);
        },
        grantVip: () => set({ vip: true }),
        setTour: (ids) => set({ tourIds: [...ids] }),
      };
    },
    { name: 'mnemosyne-casino' },
  ),
);
