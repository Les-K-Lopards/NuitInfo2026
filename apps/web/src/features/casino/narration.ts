/**
 * Narration de la visite tirée par la Roue : texte de l'IA (`POST /api/ai/narrate-tour`), avec un
 * repli sur un gabarit local si l'API est indisponible. La réponse est validée puis rendue en texte brut.
 */
import type { Exhibit, Tour, VisitorProfile } from '@mnemosyne/core/museum';

export interface Narration {
  text: string;
  source: 'ia' | 'gabarit';
}

export const NARRATION_ENDPOINT = '/api/ai/narrate-tour';
const MAX_NARRATION_LENGTH = 4_000;
export const NARRATION_TIMEOUT_MS = 15_000;

/** Texte de secours, construit sans IA à partir des œuvres tirées. */
export function templateNarration(tour: Pick<Tour, 'exhibitIds' | 'durationMinutes'>, exhibits: readonly Exhibit[]): string {
  const stops = tour.exhibitIds
    .map((id) => exhibits.find((e) => e.id === id))
    .filter((e): e is Exhibit => e !== undefined);
  if (stops.length === 0) {
    return 'Les jeux sont faits, mais aucune œuvre n’est disponible pour cette visite.';
  }
  const steps = stops.map((e, i) => `${i + 1}. ${e.title} (${e.year})`).join(' ; ');
  return `Les jeux sont faits ! Votre visite de ${tour.durationMinutes} minutes vous emmène de ${stops[0].year} à ${stops.at(-1)?.year} : ${steps}. Bonne traversée du temps.`;
}

function readText(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  const { text } = body as Record<string, unknown>;
  if (typeof text !== 'string') {
    return undefined;
  }
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed.slice(0, MAX_NARRATION_LENGTH) : undefined;
}

export async function narrateTour(
  tour: Tour,
  profile: VisitorProfile,
  exhibits: readonly Exhibit[],
  fetchImpl: typeof fetch = fetch,
): Promise<Narration> {
  const fallback: Narration = { text: templateNarration(tour, exhibits), source: 'gabarit' };
  try {
    const response = await fetchImpl(NARRATION_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tour, profile }),
      signal: AbortSignal.timeout(NARRATION_TIMEOUT_MS),
    });
    if (!response.ok) {
      return fallback;
    }
    const text = readText(await response.json());
    return text === undefined ? fallback : { text, source: 'ia' };
  } catch {
    return fallback;
  }
}
