import { DirectionalLight, Group, Mesh, MeshBasicMaterial, PointLight, Vector3 } from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MAX_SUN_INTENSITY, mountGallery } from './gallery';

const { renderer, load, intersect } = vi.hoisted(() => ({
  renderer: { setSize: vi.fn(), setPixelRatio: vi.fn(), render: vi.fn(), dispose: vi.fn() },
  load: vi.fn<
    (
      url: string,
      ready: (asset: { scene: Group }) => void,
      progress: (event: ProgressEvent) => void,
      error: () => void,
    ) => void
  >(),
  intersect: vi.fn<() => { point: Vector3 }[]>(),
}));

vi.mock('three', async (original) => ({
  ...(await original<typeof import('three')>()),
  WebGLRenderer: class {
    constructor() {
      return renderer;
    }
  },
  Raycaster: class {
    setFromCamera = vi.fn();
    intersectObject = intersect;
  },
}));
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class {
    setMeshoptDecoder() {
      return this;
    }
    load = load;
  },
}));

/** Images d'animation simulées : jsdom n'en produit pas. */
const frames = new Map<number, FrameRequestCallback>();
let frameId = 0;

function runFrame(time: number) {
  const callbacks = [...frames.values()];
  frames.clear();
  for (const callback of callbacks) callback(time);
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameId += 1;
    frames.set(frameId, callback);
    return frameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
});

afterEach(() => {
  frames.clear();
  delete document.documentElement.dataset.motion;
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  const canvas = document.createElement('canvas');
  canvas.setPointerCapture = vi.fn();
  const bounds = vi.spyOn(canvas, 'getBoundingClientRect');
  const events = {
    onPosition: vi.fn(),
    onReady: vi.fn(),
    onSelect: vi.fn(),
    onError: vi.fn(),
    onProgress: vi.fn(),
  };
  const gallery = mountGallery(canvas, events);
  const [url, ready, progress, error] = load.mock.calls.at(-1)!;
  expect(url).toBe('/museum/musee.glb');
  return { canvas, bounds, events, gallery, ready, progress, error, disconnect };
}

function loadCafe(ready: (asset: { scene: Group }) => void) {
  const scene = new Group();
  scene.position.x = 1;
  const spawn = new Group();
  spawn.name = 'spawn';
  spawn.position.z = 6;
  const exhibit = new Group();
  exhibit.userData.exhibitId = 'cafe';
  exhibit.position.set(1, 0, -4);
  scene.add(spawn, exhibit);
  ready({ scene });
}

it('publie la pose au chargement, devant l’œuvre (saut direct) et après un pas', () => {
  document.documentElement.dataset.motion = 'reduce';
  const { bounds, events, gallery, ready } = setup();
  bounds.mockReturnValue(new DOMRect(0, 0, 800, 400));
  vi.stubGlobal('devicePixelRatio', 2);
  loadCafe(ready);
  expect(events.onReady).toHaveBeenCalledWith(['cafe']);
  expect(renderer.setSize).toHaveBeenCalledWith(800, 400, false);
  expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.5);
  gallery.focus('absente');
  gallery.focus('cafe');
  gallery.step('strafeRight');
  expect(frames.size).toBe(0);
  expect(events.onPosition.mock.calls).toEqual([
    [{ x: 1, z: 6, yaw: 0 }],
    [{ x: 2, z: -2.25, yaw: 0 }],
    [{ x: 2.45, z: -2.25, yaw: 0 }],
  ]);
  gallery.dispose();
});

it('sélectionne uniquement une œuvre proche du point touché et libère ses ressources', () => {
  const { canvas, bounds, events, gallery, ready, disconnect } = setup();
  canvas.click();
  const scene = new Group();
  const materials = [new MeshBasicMaterial(), new MeshBasicMaterial()];
  const exhibit = new Mesh(undefined, materials);
  const disposed = [exhibit.geometry, ...materials].map((resource) =>
    vi.spyOn(resource, 'dispose'),
  );
  exhibit.userData.exhibitId = 'roulette';
  scene.add(exhibit);
  ready({ scene });
  expect(renderer.setSize).not.toHaveBeenCalled();
  bounds.mockReturnValue(new DOMRect(0, 0, 80, 40));
  intersect
    .mockReturnValueOnce([])
    .mockReturnValueOnce([{ point: new Vector3(3, 0, 0) }])
    .mockReturnValueOnce([{ point: new Vector3(0.1, 0, 0) }]);
  canvas.click();
  canvas.click();
  canvas.click();
  gallery.dispose();
  canvas.click();
  expect(intersect).toHaveBeenCalledTimes(3);
  expect(events.onSelect.mock.calls).toEqual([['roulette']]);
  for (const dispose of disposed) expect(dispose).toHaveBeenCalledOnce();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(renderer.dispose).toHaveBeenCalledOnce();
});

it('glisse jusqu’à l’œuvre, face à elle, puis rend la main au visiteur', () => {
  const { events, gallery, ready } = setup();
  loadCafe(ready);
  events.onPosition.mockClear();
  gallery.focus('cafe');
  expect(events.onPosition).not.toHaveBeenCalled();
  runFrame(1000);
  runFrame(1350);
  const middle = events.onPosition.mock.lastCall?.[0] as { x: number; z: number };
  expect(middle.x).toBeCloseTo(1.5);
  expect(middle.z).toBeCloseTo(1.875);
  runFrame(1700);
  expect(events.onPosition.mock.lastCall).toEqual([{ x: 2, z: -2.25, yaw: 0 }]);
  expect(frames.size).toBe(0);
  gallery.focus('cafe');
  gallery.press('forward');
  runFrame(performance.now() + 50);
  const walked = events.onPosition.mock.lastCall?.[0] as { z: number };
  expect(walked.z).toBeLessThan(-2.25);
  gallery.dispose();
  expect(frames.size).toBe(0);
});

it('marche tant qu’une action est maintenue et s’arrête quand la fenêtre perd le focus', () => {
  const { events, gallery } = setup();
  gallery.press('turnLeft');
  runFrame(performance.now() + 50);
  const turned = events.onPosition.mock.lastCall?.[0] as { yaw: number };
  expect(turned.yaw).toBeGreaterThan(0);
  gallery.release('turnLeft');
  runFrame(performance.now() + 400);
  expect(frames.size).toBe(0);
  gallery.press('forward');
  window.dispatchEvent(new Event('blur'));
  events.onPosition.mockClear();
  runFrame(performance.now() + 16);
  expect(events.onPosition).not.toHaveBeenCalled();
  expect(frames.size).toBe(0);
  gallery.dispose();
});

function pointer(type: string, init: PointerEventInit) {
  return new PointerEvent(type, { isPrimary: true, button: 0, pointerId: 1, ...init });
}

it('regarde autour en glissant, sans choisir d’œuvre à la fin du geste', () => {
  const { canvas, bounds, events, gallery, ready } = setup();
  ready({ scene: new Group() });
  bounds.mockReturnValue(new DOMRect(0, 0, 80, 40));
  intersect.mockReturnValue([]);
  events.onPosition.mockClear();
  canvas.dispatchEvent(pointer('pointerdown', { button: 2 }));
  canvas.dispatchEvent(pointer('pointerdown', { isPrimary: false }));
  canvas.dispatchEvent(pointer('pointermove', { clientX: 50 }));
  expect(canvas.setPointerCapture).not.toHaveBeenCalled();
  canvas.dispatchEvent(pointer('pointerdown', { clientX: 100, clientY: 100 }));
  expect(canvas.setPointerCapture).toHaveBeenCalledWith(1);
  canvas.dispatchEvent(pointer('pointermove', { pointerId: 2, clientX: 300 }));
  canvas.dispatchEvent(pointer('pointermove', { clientX: 140, clientY: 300 }));
  canvas.dispatchEvent(pointer('pointerup', { pointerId: 2 }));
  canvas.dispatchEvent(pointer('pointerup', {}));
  canvas.dispatchEvent(pointer('pointermove', { clientX: 400 }));
  expect(events.onPosition.mock.calls).toEqual([[{ x: 0, z: 8, yaw: 0.2 }]]);
  canvas.click();
  expect(intersect).not.toHaveBeenCalled();
  canvas.click();
  expect(intersect).toHaveBeenCalledOnce();
  gallery.dispose();
});

it('signale la progression mesurable et les erreurs, puis ignore les rappels tardifs', () => {
  const { canvas, events, gallery, ready, progress, error } = setup();
  progress(new ProgressEvent('progress', { loaded: 3 }));
  progress(new ProgressEvent('progress', { loaded: 3, total: 4 }));
  canvas.dispatchEvent(new Event('webglcontextlost'));
  error();
  gallery.dispose();
  error();
  progress(new ProgressEvent('progress', { loaded: 4, total: 4 }));
  const scene = new Group();
  const material = new MeshBasicMaterial();
  const mesh = new Mesh(undefined, material);
  const dispose = vi.spyOn(material, 'dispose');
  scene.add(mesh);
  ready({ scene });
  expect(dispose).toHaveBeenCalledOnce();
  expect(events.onProgress.mock.calls).toEqual([[75]]);
  expect(events.onError).toHaveBeenCalledTimes(2);
  expect(events.onReady).not.toHaveBeenCalled();
  expect(events.onPosition).not.toHaveBeenCalled();
});

it.each([
  ['sans lampes : ajoute un soleil d’appoint', [] as PointLight[], 1],
  ['avec ses lampes : garde son éclairage', [new PointLight()], 0],
])('éclaire un modèle %s', (_label, lamps, suns) => {
  const { gallery, ready } = setup();
  const model = new Group();
  model.add(...lamps);
  ready({ scene: model });
  const added = model.parent?.children.filter((child) => child instanceof DirectionalLight) ?? [];
  expect(added).toHaveLength(suns);
  gallery.dispose();
});

it.each([
  ['un soleil exporté en lux', 1570.9, MAX_SUN_INTENSITY],
  ['un soleil raisonnable', 2.1, 2.1],
])('plafonne %s pour ne pas brûler la scène', (_label, exported, expected) => {
  const { gallery, ready } = setup();
  const model = new Group();
  const sun = new DirectionalLight(0xffffff, exported);
  const lamp = new PointLight(0xffffff, 7);
  model.add(sun, lamp);
  ready({ scene: model });
  expect(sun.intensity).toBe(expected);
  expect(lamp.intensity).toBe(7);
  gallery.dispose();
});
