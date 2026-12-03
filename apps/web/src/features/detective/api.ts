import { assess, offlineLine, turnResponseSchema, type DetectiveTurn, type TurnResponse } from '@mnemosyne/core/detective';

export const TURN_ENDPOINT = '/api/detective/turn';

/** Même moteur que le serveur, exécuté dans le navigateur : Argus reste jouable sans API. */
export function localTurn(turns: readonly DetectiveTurn[]): TurnResponse {
  const assessment = assess(turns);
  const { evidence, probabilityAi, done, verdict } = assessment;
  return { reply: offlineLine(turns, assessment).reply, evidence, probabilityAi, done, ...(verdict ? { verdict } : {}), source: 'offline' };
}

/** Un tour d'interrogatoire ; ne rejette jamais (repli local si le réseau ou la réponse font défaut). */
export async function requestTurn(turns: readonly DetectiveTurn[], fetchImpl: typeof fetch = fetch): Promise<TurnResponse> {
  try {
    const res = await fetchImpl(TURN_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ turns }),
    });
    if (!res.ok) return localTurn(turns);
    const parsed = turnResponseSchema.safeParse(await res.json());
    return parsed.success ? parsed.data : localTurn(turns);
  } catch {
    return localTurn(turns);
  }
}
