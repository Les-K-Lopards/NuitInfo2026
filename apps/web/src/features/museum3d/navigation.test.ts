import { describe, expect, it } from 'vitest';
import {
  actionForKey,
  advanceVisitor,
  blendPose,
  facingLabel,
  guidedStops,
  MAX_PITCH,
  motionOf,
  normalizeAngle,
  poseFacing,
  STEP_ANGLE,
  stepVisitor,
  tiltView,
  TURN_SPEED,
  turnVisitor,
  walkVisitor,
  WALK_SPEED,
  type Action,
  type Pose,
} from './navigation';

const HALF_TURN = Math.PI;
const QUARTER = Math.PI / 2;
const origin: Pose = { x: 0, z: 0, yaw: 0 };

function expectPose(actual: Pose, expected: Pose) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.z).toBeCloseTo(expected.z, 6);
  expect(actual.yaw).toBeCloseTo(expected.yaw, 6);
}

describe('clavier AZERTY et QWERTY', () => {
  it.each([
    ['ArrowUp', 'forward'],
    ['z', 'forward'],
    ['W', 'forward'],
    ['ArrowDown', 'backward'],
    ['s', 'backward'],
    ['ArrowLeft', 'turnLeft'],
    ['ArrowRight', 'turnRight'],
    ['q', 'strafeLeft'],
    ['A', 'strafeLeft'],
    ['d', 'strafeRight'],
  ] as const)('%s → %s', (key, action) => {
    expect(actionForKey(key)).toBe(action);
  });

  it('laisse Tab et Entrée au navigateur', () => {
    expect(actionForKey('Tab')).toBeUndefined();
    expect(actionForKey('Enter')).toBeUndefined();
  });

  it('additionne les actions maintenues, les contraires s’annulent', () => {
    expect(motionOf(['forward', 'turnLeft'])).toEqual({ forward: 1, strafe: 0, turn: 1 });
    expect(motionOf(['forward', 'backward', 'strafeRight'])).toEqual({
      forward: 0,
      strafe: 1,
      turn: 0,
    });
  });
});

describe('marcher dans le sens du regard', () => {
  it.each([
    ['face au fond', 0, 0, -1],
    ['face aux salles 1, 3 et 5', QUARTER, -1, 0],
    ['face à l’entrée', HALF_TURN, 0, 1],
  ])('avance %s', (_label, yaw, x, z) => {
    expectPose(walkVisitor({ x: 0, z: 0, yaw }, 1, 0), { x, z, yaw });
  });

  it('fait un pas de côté perpendiculaire au regard', () => {
    expectPose(walkVisitor(origin, 0, 1), { x: 1, z: 0, yaw: 0 });
    expectPose(walkVisitor({ ...origin, yaw: QUARTER }, 0, 1), { x: 0, z: -1, yaw: QUARTER });
  });

  it('glisse le long d’un mur au lieu de s’y arrêter', () => {
    const diagonal = { x: 2.5, z: -5.5, yaw: -Math.PI / 4 };
    const next = walkVisitor(diagonal, 1, 0);
    expect(next.x).toBeCloseTo(2.5);
    expect(next.z).toBeCloseTo(-5.5 - Math.SQRT1_2);
  });

  it.each([
    [0, -28.5, 0],
    [0, 9.6, HALF_TURN],
    [11.4, 0, -QUARTER],
    [5, -4.5, 0],
  ])('reste en place contre le mur en %s,%s', (x, z, yaw) => {
    const pose = { x, z, yaw };
    expectPose(walkVisitor(pose, 0.45, 0), pose);
  });

  it('ne bouge pas hors du sol', () => {
    const lost = { x: 50, z: 50, yaw: 0 };
    expect(walkVisitor(lost, 1, 0)).toBe(lost);
  });

  it.each([0, -11, -22])('entre dans la galerie de centre %s', (z) => {
    expectPose(walkVisitor({ x: 2.8, z, yaw: 0 }, 0, 0.45), { x: 3.25, z, yaw: 0 });
  });
});

describe('tourner et regarder', () => {
  it('ramène le lacet dans [−π, π]', () => {
    expect(normalizeAngle(3 * HALF_TURN)).toBeCloseTo(-HALF_TURN);
    expect(turnVisitor({ ...origin, yaw: 3 }, 1).yaw).toBeCloseTo(4 - 2 * Math.PI);
  });

  it('borne le tangage à ±35°', () => {
    expect(tiltView(0, 0.2)).toBeCloseTo(0.2);
    expect(tiltView(0.5, 1)).toBe(MAX_PITCH);
    expect(tiltView(-0.5, -1)).toBe(-MAX_PITCH);
  });

  it.each([
    [0, 'vers le fond du musée'],
    [QUARTER, 'vers les salles 1, 3 et 5'],
    [-QUARTER, 'vers les salles 2, 4 et 6'],
    [HALF_TURN, 'vers l’entrée'],
    [-3, 'vers l’entrée'],
  ])('décrit le regard %s en mots', (yaw, label) => {
    expect(facingLabel(yaw)).toBe(label);
  });
});

describe('mouvement continu et pas discrets', () => {
  it('avance à 2,5 m/s et tourne à 100°/s', () => {
    const moved = advanceVisitor(origin, motionOf(['forward']), 0.2);
    expectPose(moved, { x: 0, z: -WALK_SPEED * 0.2, yaw: 0 });
    const turned = advanceVisitor(origin, motionOf(['turnRight']), 0.5);
    expectPose(turned, { x: 0, z: 0, yaw: -TURN_SPEED * 0.5 });
  });

  it('ne va pas plus vite en diagonale', () => {
    const moved = advanceVisitor(origin, motionOf(['forward', 'strafeRight']), 1);
    expect(Math.hypot(moved.x, moved.z)).toBeCloseTo(WALK_SPEED);
  });

  it.each<[Action, Pose]>([
    ['forward', { x: 0, z: -0.45, yaw: 0 }],
    ['backward', { x: 0, z: 0.45, yaw: 0 }],
    ['strafeLeft', { x: -0.45, z: 0, yaw: 0 }],
    ['strafeRight', { x: 0.45, z: 0, yaw: 0 }],
    ['turnLeft', { x: 0, z: 0, yaw: STEP_ANGLE }],
    ['turnRight', { x: 0, z: 0, yaw: -STEP_ANGLE }],
  ])('un pas %s', (action, expected) => {
    expectPose(stepVisitor(origin, action), expected);
  });
});

describe('se placer devant une œuvre', () => {
  it('se place côté entrée, face à l’œuvre', () => {
    expectPose(poseFacing({ x: -10.29, z: 1.52 }), { x: -10.29, z: 3.27, yaw: 0 });
  });

  it('choisit un autre côté praticable et regarde l’œuvre', () => {
    const pose = poseFacing({ x: 0, z: 9 });
    expectPose(pose, { x: 1.75, z: 9, yaw: QUARTER });
  });

  it('a une pose de repli hors du plan', () => {
    expectPose(poseFacing({ x: 50, z: 50 }), { x: 50, z: 51.75, yaw: 0 });
  });

  it('interpole par le plus court chemin angulaire', () => {
    const from = { x: 0, z: 0, yaw: 3 };
    const to = { x: 2, z: -4, yaw: -3 };
    expectPose(blendPose(from, to, 0), from);
    expectPose(blendPose(from, to, 1), to);
    const middle = blendPose(from, to, 0.5);
    expectPose(middle, { x: 1, z: -2, yaw: normalizeAngle(3 + (2 * Math.PI - 6) / 2) });
  });
});

it('conserve les étapes disponibles dans leur ordre de visite', () => {
  expect(guidedStops(['b', 'c', 'a', 'b'], ['a', 'b'])).toEqual(['b', 'a']);
  expect(guidedStops([], ['a'])).toEqual([]);
});
