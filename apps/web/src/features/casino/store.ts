/**
 * Store du Casino du Temps (zustand persistant dans localStorage), consommé par tout le site :
 * le musée appelle `learn` (œuvre lue, quiz réussi, visite terminée), Argus `grantVip` + `earn`,
 * la 3D lit `tourIds`.
 *
 * Toute la logique (plafonds, anti-farm, Elo, cartes) vit dans `@mnemosyne/core/casino` ; ce store ne
 * fait que la brancher sur l'état du navigateur. Les jetons ne s'achètent pas : aucune action d'achat.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  addToCollection,
  CARDS,
  CHIP_LIMITS,
  claimLearningReward,
  ELO,
  openBooster as drawBooster,
  recordChipEvent,
  reinforceInterests,
  updateElo,
  type BoosterResult,
  type ChipEvent,
  type ChronoCard,
  type LearningAction,
  type Stake,
} from '@mnemosyne/core/casino';
import { createRng, type Rng } from '@mnemosyne/core/shared';
import { SECRET_BONUS, type SecretCode } from './easterEggs';
import {
  initialCasinoData,
  ledgerOf,
  nextBluffProgress,
  pickCasinoData,
  restoreCasinoData,
  type Avatar,
  type CasinoData,
} from './storeData';

export type { Avatar, BluffProgress, BluffRecord, CasinoData } from './storeData';

export interface CasinoActions {
  earn(amount: number, reason: string): void;
  /** Renvoie false si le montant est invalide ou dépasse le solde (jamais de dette). */
  bet(amount: number, reason: string): boolean;
  payout(amount: number, reason: string): void;
  grantVip(): void;
  setTour(ids: string[]): void;
  /** Récompense une action d'apprentissage (une fois par cible) et renforce les intérêts. Renvoie les jetons gagnés. */
  learn(action: LearningAction, tags?: readonly string[]): number;
  /** Enregistre une manche de Vrai ou Bluff : cotes Elo, historique de calibration, jetons. */
  recordBluff(round: { cardId: string; stake: Stake; correct: boolean; chips: number }): void;
  /** Récompense un code secret, une seule fois. Renvoie les jetons offerts (0 si déjà trouvé). */
  claimSecret(code: SecretCode): number;
  /** Ouvre un booster de Cartes Chrono contre des jetons ; undefined si le solde ne suffit pas. */
  openBooster(deck: readonly ChronoCard[], rng?: Rng): BoosterResult | undefined;
  toggleSound(): void;
  toggleSecretCodes(): void;
  setAvatar(avatar: Avatar): void;
  reset(): void;
}

export type CasinoState = CasinoData & CasinoActions;

export const VIP_BONUS = 25;
export const STARTING_BALANCE = CHIP_LIMITS.startingBalance;

const isValidAmount = (amount: number) => Number.isInteger(amount) && amount > 0;

export const useCasinoStore = create<CasinoState>()(
  persist(
    (set, get) => {
      const apply = (type: ChipEvent['type'], amount: number, reason: string) => {
        if (isValidAmount(amount)) {
          const event: ChipEvent = { type, amount, reason, at: Date.now() };
          set((state) => recordChipEvent(ledgerOf(state), event));
        }
      };
      const debit = (amount: number, reason: string) => {
        if (!isValidAmount(amount) || amount > get().balance) {
          return false;
        }
        apply('bet', amount, reason);
        return true;
      };
      return {
        ...initialCasinoData(),
        earn: (amount, reason) => apply('earn', amount, reason),
        bet: debit,
        payout: (amount, reason) => apply('payout', amount, reason),
        grantVip: () => {
          if (!get().vip) {
            set({ vip: true });
            apply('bonus', VIP_BONUS, 'vip:argus');
          }
        },
        setTour: (ids) => set({ tourIds: [...ids] }),
        learn: (action, tags = []) => {
          const state = get();
          const { ledger, granted } = claimLearningReward(ledgerOf(state), action, Date.now());
          const reading = action.kind === 'exhibit-read' || action.kind === 'quiz-passed';
          set({
            ...ledger,
            interests: tags.length > 0 ? reinforceInterests(state.interests, tags, 1) : state.interests,
            visited:
              reading && !state.visited.includes(action.targetId) ? [...state.visited, action.targetId] : state.visited,
          });
          return granted;
        },
        recordBluff: ({ cardId, stake, correct, chips }) => {
          const { bluff, balance } = get();
          const elo = updateElo(bluff.rating, bluff.itemRatings[cardId] ?? ELO.initial, correct);
          set({ bluff: nextBluffProgress(bluff, { cardId, stake, correct, elo }) });
          if (chips > 0) {
            apply('payout', chips, `bluff:${cardId}`);
          } else if (chips < 0) {
            debit(Math.min(-chips, balance), `bluff:${cardId}`);
          }
        },
        claimSecret: (code) => {
          if (get().eggs.includes(code)) {
            return 0;
          }
          set((state) => ({ eggs: [...state.eggs, code] }));
          apply('bonus', SECRET_BONUS[code], `secret:${code}`);
          return SECRET_BONUS[code];
        },
        openBooster: (deck, rng = createRng()) => {
          if (deck.length === 0 || !debit(CARDS.boosterCost, 'booster')) {
            return undefined;
          }
          const result = addToCollection(deck, get().collection, drawBooster(deck, rng));
          set((state) => ({ collection: result.collection, jackpots: [...state.jackpots, ...result.jackpots] }));
          apply('payout', result.refund, 'booster:doublons');
          for (const room of result.jackpots) {
            apply('bonus', CARDS.jackpotBonus, `jackpot:${room}`);
          }
          return result;
        },
        toggleSound: () => set((state) => ({ sound: !state.sound })),
        toggleSecretCodes: () => set((state) => ({ secretCodes: !state.secretCodes })),
        setAvatar: (avatar) => set({ avatar }),
        reset: () => set(initialCasinoData()),
      };
    },
    {
      name: 'mnemosyne-casino',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): CasinoData => pickCasinoData(state),
      merge: (persisted, current) => ({ ...current, ...restoreCasinoData(persisted) }),
    },
  ),
);
