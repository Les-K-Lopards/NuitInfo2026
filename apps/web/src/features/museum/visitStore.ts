import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Jetons de mémoire gagnés en apprenant (jamais achetables). */
export const READ_REWARD = 5;
export const QUIZ_REWARD = 15;

interface VisitState {
  /** Œuvres dont le cartel a été ouvert. */
  visited: string[];
  /** Souvenirs stabilisés : œuvres comprises (quiz réussi, ou œuvre sans quiz lue). */
  stabilized: string[];
  favorites: string[];
  /** Renvoie vrai à la première visite seulement. */
  markVisited(id: string): boolean;
  /** Renvoie vrai à la première stabilisation seulement. */
  stabilize(id: string): boolean;
  toggleFavorite(id: string): void;
  reset(): void;
}

const addOnce = (list: readonly string[], id: string): string[] => (list.includes(id) ? [...list] : [...list, id]);

/** Parcours du visiteur, gardé dans son navigateur (clé `mnemosyne-visite`). */
export const useVisitStore = create<VisitState>()(
  persist(
    (set, get) => ({
      visited: [],
      stabilized: [],
      favorites: [],
      markVisited: (id) => {
        const first = !get().visited.includes(id);
        set((state) => ({ visited: addOnce(state.visited, id) }));
        return first;
      },
      stabilize: (id) => {
        const first = !get().stabilized.includes(id);
        set((state) => ({ stabilized: addOnce(state.stabilized, id), visited: addOnce(state.visited, id) }));
        return first;
      },
      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((favorite) => favorite !== id)
            : [...state.favorites, id],
        })),
      reset: () => set({ visited: [], stabilized: [], favorites: [] }),
    }),
    { name: 'mnemosyne-visite' },
  ),
);

/** Indice de mémoire : part des œuvres stabilisées, en pourcentage entier. */
export function memoryIndex(stabilized: readonly string[], totalExhibits: number): number {
  if (totalExhibits <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((stabilized.length / totalExhibits) * 100));
}
