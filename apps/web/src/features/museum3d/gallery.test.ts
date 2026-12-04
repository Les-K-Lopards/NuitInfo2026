import { DirectionalLight, Group, Mesh, MeshBasicMaterial, PointLight, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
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

afterEach(() => {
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

it('publie la position mondiale au chargement, au focus et après un déplacement', () => {
  const { bounds, events, gallery, ready } = setup();
  bounds.mockReturnValue(new DOMRect(0, 0, 800, 400));
  vi.stubGlobal('devicePixelRatio', 2);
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
  expect(events.onReady).toHaveBeenCalledWith(['cafe']);
  expect(renderer.setSize).toHaveBeenCalledWith(800, 400, false);
  expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.5);
  gallery.focus('absente');
  gallery.focus('cafe');
  expect(gallery.move('Tab')).toBe(false);
  expect(gallery.move('ArrowRight')).toBe(true);
  expect(events.onPosition.mock.calls).toEqual([
    [{ x: 1, z: 6 }],
    [{ x: 2, z: -2.25 }],
    [{ x: 2.45, z: -2.25 }],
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
  expect(renderer.render).not.toHaveBeenCalled();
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
