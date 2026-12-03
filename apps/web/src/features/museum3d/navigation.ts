export interface Position {
  x: number;
  z: number;
}

const steps: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['arrowup', [0, -1]], ['w', [0, -1]], ['z', [0, -1]],
  ['arrowdown', [0, 1]], ['s', [0, 1]],
  ['arrowleft', [-1, 0]], ['a', [-1, 0]], ['q', [-1, 0]],
  ['arrowright', [1, 0]], ['d', [1, 0]],
]);

function onFloor({ x, z }: Position): boolean {
  if (Math.abs(x) < 2.85) return z > -28.65 && z < 9.75;
  return Math.abs(x) < 11.6 && [0, -11, -22].some((center) =>
    z > center - 4.65 && z < center + 4.75
  );
}

/** Axes monde glTF. Une touche non reconnue reste disponible pour le navigateur. */
export function moveVisitor(position: Position, key: string): Position | undefined {
  const step = steps.get(key.toLowerCase());
  if (!step) return undefined;
  const next = { x: position.x + step[0] * 0.45, z: position.z + step[1] * 0.45 };
  return onFloor(next) ? next : position;
}

/** Garde l’ordre de la roue et ignore les œuvres absentes de la scène chargée. */
export function guidedStops(tourIds: readonly string[], visibleIds: readonly string[]): string[] {
  const visible = new Set(visibleIds);
  return [...new Set(tourIds)].filter((id) => visible.has(id));
}
