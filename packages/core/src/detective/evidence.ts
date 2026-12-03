import type { Evidence } from './contract';

/** Un indice trouvé par une règle, avant d'être rattaché à une réponse. */
export interface Hit {
  key: string;
  weight: number;
  label: string;
  quote?: string;
}

export type Rule<C> = (ctx: C) => Hit | null;

export function applyRules<C>(rules: readonly Rule<C>[], ctx: C): Hit[] {
  return rules.map((rule) => rule(ctx)).filter((hit): hit is Hit => hit !== null);
}

/** Raison lisible qui cite la réponse : « Réponse 2, « … » : tiret cadratin… ». */
export function toEvidence(hit: Hit, turn: number): Evidence {
  const quoted = hit.quote ? `, « ${hit.quote} »` : '';
  return {
    id: `${hit.key}:${turn}`,
    weight: hit.weight,
    reason: `Réponse ${turn}${quoted} : ${hit.label}.`,
    ...(hit.quote ? { quote: hit.quote } : {}),
  };
}

/** Numéro de réponse d'un indice (id « clé:n »), 0 pour un indice global. */
export function turnOf(evidence: Evidence): number {
  const n = Number(evidence.id.slice(evidence.id.lastIndexOf(':') + 1));
  return Number.isInteger(n) ? n : 0;
}
