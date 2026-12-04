import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  Light,
  Mesh,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { moveVisitor, type Position } from './navigation';

interface GalleryEvents {
  onReady(ids: string[]): void;
  onProgress(percent: number): void;
  onPosition(position: Position): void;
  onSelect(id: string): void;
  onError(): void;
}

function disposeModel(model: Object3D) {
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) material.dispose();
  });
}

/** Lumière d’ambiance : discrète si le GLB apporte ses lampes, sinon complétée par un « soleil ». */
const FILL_WITH_MODEL_LIGHTS = 0.6;
const FILL_ALONE = 1.2;
/** Plafond d’un soleil exporté : Blender peut écrire des lux (1 500 et plus), ce qui brûle la scène. */
export const MAX_SUN_INTENSITY = 4;

function lightScene(scene: Scene, model: Object3D, fill: HemisphereLight) {
  let modelLights = false;
  model.traverse((object) => {
    if (!(object instanceof Light)) return;
    modelLights = true;
    if (object instanceof DirectionalLight) {
      object.intensity = Math.min(object.intensity, MAX_SUN_INTENSITY);
    }
  });
  if (modelLights) return;
  fill.intensity = FILL_ALONE;
  const sun = new DirectionalLight(0xfff6e6, 1.6);
  sun.position.set(4, 10, 6);
  scene.add(sun);
}

export function mountGallery(canvas: HTMLCanvasElement, events: GalleryEvents) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  scene.background = new Color(0xe9dfca);
  const fill = new HemisphereLight(0xfff5dd, 0x929eaf, FILL_WITH_MODEL_LIGHTS);
  scene.add(fill);
  const camera = new PerspectiveCamera(65, 1, 0.05, 100);
  camera.position.set(0, 1.65, 8);
  const anchors = new Map<string, Vector3>();
  let model: Object3D | undefined;
  let disposed = false;

  function draw() {
    renderer.render(scene, camera);
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw();
  }

  function reportPosition() {
    events.onPosition({ x: camera.position.x, z: camera.position.z });
  }

  function focus(id: string) {
    const point = anchors.get(id);
    if (!point) return;
    camera.position.set(point.x, 1.65, point.z + 1.75);
    camera.lookAt(point);
    reportPosition();
    draw();
  }

  function click(event: MouseEvent) {
    if (!model) return;
    const rect = canvas.getBoundingClientRect();
    const pointer = new Vector2(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (event.clientY - rect.top)) / rect.height,
    );
    const ray = new Raycaster();
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(model)[0];
    if (!hit) return;
    for (const [id, point] of anchors) {
      if (hit.point.distanceTo(point) < 0.92) {
        events.onSelect(id);
        return;
      }
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('click', click);
  const lost = () => {
    if (!disposed) events.onError();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    '/museum/musee.glb',
    ({ scene: loaded }) => {
      if (disposed) {
        disposeModel(loaded);
        return;
      }
      model = loaded;
      scene.add(loaded);
      lightScene(scene, loaded, fill);
      loaded.traverse((object) => {
        const id: unknown = object.userData.exhibitId;
        if (typeof id === 'string') anchors.set(id, object.getWorldPosition(new Vector3()));
        if (object.name === 'spawn') object.getWorldPosition(camera.position);
      });
      resize();
      reportPosition();
      events.onReady([...anchors.keys()]);
    },
    (event) => {
      if (!disposed && event.total > 0) events.onProgress((100 * event.loaded) / event.total);
    },
    lost,
  );

  return {
    focus,
    move(key: string) {
      const next = moveVisitor(camera.position, key);
      if (!next) return false;
      camera.position.set(next.x, 1.65, next.z);
      reportPosition();
      draw();
      return true;
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      canvas.removeEventListener('click', click);
      canvas.removeEventListener('webglcontextlost', lost);
      if (model) disposeModel(model);
      renderer.dispose();
    },
  };
}
