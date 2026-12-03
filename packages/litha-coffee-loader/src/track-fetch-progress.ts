/** Avancement d'un téléchargement. */
export interface FetchProgress {
  /** Octets reçus. */
  loaded: number;
  /** Taille annoncée (`Content-Length`), absente si inconnue. */
  total: number | null;
  /** Pourcentage 0–100, `null` si la taille est inconnue. */
  percent: number | null;
  /** `true` au dernier appel, quand le corps est entièrement lu. */
  done: boolean;
}

/** Tout objet doté de `setProgress` (un `CoffeeLoader` par exemple). */
export interface ProgressTarget {
  setProgress(value: number): unknown;
}

export type ProgressSink = ((progress: FetchProgress) => void) | ProgressTarget;

/** Taille annoncée par `Content-Length`, ou `null` si absente, invalide ou nulle. */
export function readContentLength(headers: Headers): number | null {
  const total = Number(headers.get('content-length'));
  return Number.isFinite(total) && total > 0 ? total : null;
}

function toCallback(sink: ProgressSink): (progress: FetchProgress) => void {
  if (typeof sink === 'function') {
    return sink;
  }
  return (progress) => {
    if (progress.percent !== null) {
      sink.setProgress(progress.percent);
    }
  };
}

function percentOf(loaded: number, total: number | null): number | null {
  if (total === null) {
    return null;
  }
  // Un corps compressé peut dépasser Content-Length : on plafonne à 99 % avant la fin réelle.
  return Math.min(99, (loaded / total) * 100);
}

/**
 * Suit la progression réelle d'un téléchargement.
 * Renvoie une nouvelle `Response` équivalente : lisez-la normalement (`json()`, `arrayBuffer()`…)
 * et `onProgress` (fonction ou `CoffeeLoader`) est appelé à chaque morceau reçu.
 *
 * ```ts
 * const response = trackFetchProgress(await fetch('/musee.glb'), loader);
 * const buffer = await response.arrayBuffer();
 * ```
 */
export function trackFetchProgress(response: Response, onProgress: ProgressSink): Response {
  const report = toCallback(onProgress);
  const total = readContentLength(response.headers);
  const body = response.body;
  if (body === null) {
    report({ loaded: 0, total, percent: 100, done: true });
    return response;
  }

  const reader = body.getReader();
  let loaded = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        report({ loaded, total, percent: 100, done: true });
        controller.close();
        return;
      }
      loaded += value.byteLength;
      report({ loaded, total, percent: percentOf(loaded, total), done: false });
      controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });

  return new Response(stream, {
    headers: response.headers,
    status: response.status,
    statusText: response.statusText,
  });
}
