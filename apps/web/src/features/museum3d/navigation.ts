export interface Position {
  x: number;
  z: number;
}

/**
 * Pose du visiteur au sol, repère glTF. `yaw` en radians : 0 regarde vers le fond de la nef (−Z),
 * un angle positif tourne vers la gauche (règle de la main droite autour de +Y, comme three.js).
 */
export interface Pose extends Position {
  yaw: number;
}

export type Action =
  'forward' | 'backward' | 'turnLeft' | 'turnRight' | 'strafeLeft' | 'strafeRight';

/** Intention de mouvement : avancer (+) ou reculer (−), pas de côté vers la droite (+), tourner à gauche (+). */
export interface Motion {
  forward: number;
  strafe: number;
  turn: number;
}

const degrees = (value: number) => (value * Math.PI) / 180;

export const EYE_HEIGHT = 1.65;
/** Vitesse de marche, en mètres par seconde. */
export const WALK_SPEED = 2.5;
/** Vitesse de rotation, en radians par seconde (100°/s). */
export const TURN_SPEED = degrees(100);
/** Tangage maximal vers le haut ou le bas. */
export const MAX_PITCH = degrees(35);
/** Rotation du regard par pixel glissé. */
export const LOOK_SPEED = 0.005;
/** Un appui, même bref, dure au moins ce temps : un simple clic fait un pas de 45 cm (ou 18°). */
export const MIN_PRESS_SECONDS = 0.18;
/** Pas discret (bouton activé au clavier) : 45 cm, ou 15° pour tourner. */
export const STEP_DISTANCE = 0.45;
export const STEP_ANGLE = degrees(15);
/** Distance de lecture d'une œuvre. */
export const VIEWING_DISTANCE = 1.75;

const keyActions: ReadonlyMap<string, Action> = new Map([
  ['arrowup', 'forward'],
  ['z', 'forward'],
  ['w', 'forward'],
  ['arrowdown', 'backward'],
  ['s', 'backward'],
  ['arrowleft', 'turnLeft'],
  ['arrowright', 'turnRight'],
  ['q', 'strafeLeft'],
  ['a', 'strafeLeft'],
  ['d', 'strafeRight'],
]);

/** Clavier AZERTY et QWERTY. Une touche non reconnue reste disponible pour le navigateur. */
export function actionForKey(key: string): Action | undefined {
  return keyActions.get(key.toLowerCase());
}

const axes: Readonly<Record<Action, readonly [forward: number, strafe: number, turn: number]>> = {
  forward: [1, 0, 0],
  backward: [-1, 0, 0],
  strafeLeft: [0, -1, 0],
  strafeRight: [0, 1, 0],
  turnLeft: [0, 0, 1],
  turnRight: [0, 0, -1],
};

/** Somme des actions maintenues (deux actions opposées s'annulent). */
export function motionOf(actions: Iterable<Action>): Motion {
  const motion = { forward: 0, strafe: 0, turn: 0 };
  for (const action of actions) {
    const [forward, strafe, turn] = axes[action];
    motion.forward += forward;
    motion.strafe += strafe;
    motion.turn += turn;
  }
  return motion;
}

/** Sol praticable : la nef centrale et les six galeries qui s'ouvrent sur elle (docs/3d.md). */
function onFloor({ x, z }: Position): boolean {
  if (Math.abs(x) < 2.85) return z > -28.65 && z < 9.75;
  return (
    Math.abs(x) < 11.6 && [0, -11, -22].some((center) => z > center - 4.65 && z < center + 4.75)
  );
}

const TURN = 2 * Math.PI;

/** Ramène un angle dans [−π, π]. */
export function normalizeAngle(angle: number): number {
  return angle - TURN * Math.round(angle / TURN);
}

export function turnVisitor(pose: Pose, angle: number): Pose {
  return { ...pose, yaw: normalizeAngle(pose.yaw + angle) };
}

/** Borne le tangage pour ne jamais regarder à la verticale. */
export function tiltView(pitch: number, angle: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch + angle));
}

/**
 * Marche dans le repère du regard (mètres). Contre un mur, le visiteur glisse le long de celui-ci
 * plutôt que de s'arrêter net ; s'il ne peut aller nulle part, il reste en place.
 */
export function walkVisitor(pose: Pose, forward: number, strafe: number): Pose {
  const sin = Math.sin(pose.yaw);
  const cos = Math.cos(pose.yaw);
  const dx = -sin * forward + cos * strafe;
  const dz = -cos * forward - sin * strafe;
  const next = [
    { x: pose.x + dx, z: pose.z + dz },
    { x: pose.x + dx, z: pose.z },
    { x: pose.x, z: pose.z + dz },
  ].find(onFloor);
  return next ? { ...next, yaw: pose.yaw } : pose;
}

/** Mouvement continu pendant `seconds` ; la diagonale n'est pas plus rapide que la marche droite. */
export function advanceVisitor(pose: Pose, motion: Motion, seconds: number): Pose {
  const turned = turnVisitor(pose, motion.turn * TURN_SPEED * seconds);
  const length = Math.hypot(motion.forward, motion.strafe);
  if (length === 0) return turned;
  const scale = (WALK_SPEED * seconds) / Math.max(length, 1);
  return walkVisitor(turned, motion.forward * scale, motion.strafe * scale);
}

/** Un pas discret, sans animation. */
export function stepVisitor(pose: Pose, action: Action): Pose {
  const [forward, strafe, turn] = axes[action];
  return walkVisitor(
    turnVisitor(pose, turn * STEP_ANGLE),
    forward * STEP_DISTANCE,
    strafe * STEP_DISTANCE,
  );
}

/** Lacet qui fait regarder `to` depuis `from`. */
export function yawToward(from: Position, to: Position): number {
  return Math.atan2(from.x - to.x, from.z - to.z);
}

const approaches = [
  [0, 1],
  [1, 0],
  [-1, 0],
  [0, -1],
] as const;

/** Place le visiteur devant l'œuvre et face à elle : côté entrée (+Z) si possible, sinon du premier côté praticable. */
export function poseFacing(anchor: Position): Pose {
  for (const [ux, uz] of approaches) {
    const spot = { x: anchor.x + ux * VIEWING_DISTANCE, z: anchor.z + uz * VIEWING_DISTANCE };
    if (onFloor(spot)) return { ...spot, yaw: yawToward(spot, anchor) };
  }
  return { x: anchor.x, z: anchor.z + VIEWING_DISTANCE, yaw: 0 };
}

/** Interpolation adoucie entre deux poses, par le plus court chemin angulaire. */
export function blendPose(from: Pose, to: Pose, t: number): Pose {
  const eased = t * t * (3 - 2 * t);
  return {
    x: from.x + (to.x - from.x) * eased,
    z: from.z + (to.z - from.z) * eased,
    yaw: normalizeAngle(from.yaw + normalizeAngle(to.yaw - from.yaw) * eased),
  };
}

/** Direction du regard en mots, pour le plan et les lecteurs d'écran. */
export function facingLabel(yaw: number): string {
  const quarter = Math.round(normalizeAngle(yaw) / (Math.PI / 2));
  if (quarter === 0) return 'vers le fond du musée';
  if (quarter === 1) return 'vers les salles 1, 3 et 5';
  if (quarter === -1) return 'vers les salles 2, 4 et 6';
  return 'vers l’entrée';
}

/** Garde l’ordre de la roue et ignore les œuvres absentes de la scène chargée. */
export function guidedStops(tourIds: readonly string[], visibleIds: readonly string[]): string[] {
  const visible = new Set(visibleIds);
  return [...new Set(tourIds)].filter((id) => visible.has(id));
}
