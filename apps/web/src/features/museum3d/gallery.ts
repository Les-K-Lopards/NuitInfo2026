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
import { prefersReducedMotion } from '../casino/hooks/useReducedMotion';
import { createMotionLoop } from './motionLoop';
import {
  advanceVisitor,
  blendPose,
  EYE_HEIGHT,
  LOOK_SPEED,
  poseFacing,
  stepVisitor,
  tiltView,
  turnVisitor,
  type Action,
  type Pose,
} from './navigation';

interface GalleryEvents {
  onReady(ids: string[]): void;
  onProgress(percent: number): void;
  onPosition(pose: Pose): void;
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
/** Durée du trajet jusqu'à une œuvre (sauf mouvement réduit : saut direct). */
const GLIDE_MS = 700;
/** Au-delà de ce glissé (en pixels), le geste regarde autour de soi et ne choisit pas d'œuvre. */
const DRAG_THRESHOLD = 6;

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

interface Drag {
  pointer: number;
  x: number;
  y: number;
  travelled: number;
}

export function mountGallery(canvas: HTMLCanvasElement, events: GalleryEvents) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  scene.background = new Color(0xe9dfca);
  const fill = new HemisphereLight(0xfff5dd, 0x929eaf, FILL_WITH_MODEL_LIGHTS);
  scene.add(fill);
  const camera = new PerspectiveCamera(65, 1, 0.05, 100);
  camera.rotation.order = 'YXZ';
  const anchors = new Map<string, Vector3>();
  let model: Object3D | undefined;
  let disposed = false;
  let pose: Pose = { x: 0, z: 8, yaw: 0 };
  let pitch = 0;
  let glide: number | undefined;
  let drag: Drag | undefined;
  let dragged = false;

  function draw() {
    renderer.render(scene, camera);
  }

  function place(next: Pose) {
    pose = next;
    camera.position.set(next.x, EYE_HEIGHT, next.z);
    camera.rotation.set(pitch, next.yaw, 0);
    events.onPosition(next);
    draw();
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

  function stopGlide() {
    if (glide !== undefined) cancelAnimationFrame(glide);
    glide = undefined;
  }

  function glideTo(target: Pose) {
    const from = pose;
    const fromPitch = pitch;
    let start: number | undefined;
    const frame = (time: number) => {
      start ??= time;
      const t = Math.min((time - start) / GLIDE_MS, 1);
      pitch = fromPitch * (1 - t);
      place(blendPose(from, target, t));
      glide = t < 1 ? requestAnimationFrame(frame) : undefined;
    };
    glide = requestAnimationFrame(frame);
  }

  /** Place le visiteur devant l'œuvre, face à elle ; saut direct si le mouvement est réduit. */
  function focus(id: string) {
    const anchor = anchors.get(id);
    if (!anchor) return;
    stopGlide();
    const target = poseFacing(anchor);
    if (!prefersReducedMotion()) {
      glideTo(target);
      return;
    }
    pitch = 0;
    place(target);
  }

  const motion = createMotionLoop((input, seconds) => {
    stopGlide();
    place(advanceVisitor(pose, input, seconds));
  });

  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    stopGlide();
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, travelled: 0 };
    dragged = false;
    canvas.setPointerCapture(event.pointerId);
  }

  /** Glisser fait tourner la scène avec le doigt, comme une photo panoramique. */
  function pointerMove(event: PointerEvent) {
    if (drag?.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.travelled += Math.abs(dx) + Math.abs(dy);
    dragged = drag.travelled > DRAG_THRESHOLD;
    pitch = tiltView(pitch, dy * LOOK_SPEED);
    place(turnVisitor(pose, dx * LOOK_SPEED));
  }

  function pointerUp(event: PointerEvent) {
    if (drag?.pointer === event.pointerId) drag = undefined;
  }

  function click(event: MouseEvent) {
    if (dragged) {
      dragged = false;
      return;
    }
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
        focus(id);
        events.onSelect(id);
        return;
      }
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const listeners = [
    ['click', click],
    ['pointerdown', pointerDown],
    ['pointermove', pointerMove],
    ['pointerup', pointerUp],
    ['pointercancel', pointerUp],
  ] as const;
  for (const [type, listener] of listeners) canvas.addEventListener(type, listener);
  window.addEventListener('blur', motion.releaseAll);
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
        if (object.name === 'spawn') {
          const { x, z } = object.getWorldPosition(new Vector3());
          pose = { x, z, yaw: 0 };
        }
      });
      resize();
      place(pose);
      events.onReady([...anchors.keys()]);
    },
    (event) => {
      if (!disposed && event.total > 0) events.onProgress((100 * event.loaded) / event.total);
    },
    lost,
  );

  return {
    focus,
    /** Début d'un appui maintenu (touche ou bouton) : mouvement continu jusqu'au relâchement. */
    press(action: Action) {
      stopGlide();
      motion.press(action);
    },
    release: motion.release,
    releaseAll: motion.releaseAll,
    /** Un pas discret (bouton activé au clavier). */
    step(action: Action) {
      stopGlide();
      place(stepVisitor(pose, action));
    },
    dispose() {
      disposed = true;
      stopGlide();
      motion.dispose();
      observer.disconnect();
      for (const [type, listener] of listeners) canvas.removeEventListener(type, listener);
      window.removeEventListener('blur', motion.releaseAll);
      canvas.removeEventListener('webglcontextlost', lost);
      if (model) disposeModel(model);
      renderer.dispose();
    },
  };
}

export type Gallery = ReturnType<typeof mountGallery>;
