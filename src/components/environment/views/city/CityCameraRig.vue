<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef, watch } from "vue";
import { useLoop, useTres } from "@tresjs/core";
import type { PerspectiveCamera } from "three";
import { PANEL_MARGIN, PANEL_WIDTH } from "../../../panels/panels.ts";
import {
  dragTo,
  edgeScroll,
  eyeAt,
  frameShot,
  groundAt,
  leave,
  lensAt,
  stepRig,
  verticalFov,
  visit,
  zoomBy,
  type CameraRig,
  type RigInput,
  type Shot,
} from "./camera-rig.ts";
import { prefersStill } from "./motion.ts";

/**
 * The city camera. It turns wheel, drag, keys and edge scroll into rig input and
 * copies the rig to the `three` camera each frame. The math is in `camera-rig.ts`.
 *
 * The wheel and the keys act only while the pointer is over the city, so the rest of
 * the page keeps its own scrolling and typing.
 *
 * While a panel is open, `shot` is the place it is about. The camera flies there, and
 * back when the panel closes.
 */
const props = defineProps<{ rig: CameraRig; shot: Shot | null }>();

const emit = defineEmits<{
  /** The player clicked the city, and did not drag it. In the range of `groundAt`. */
  tap: [nx: number, ny: number, aspect: number];
  /** The camera has its pose for this frame. The canvas size is in CSS pixels. */
  moved: [width: number, height: number];
}>();

const { renderer, sizes } = useTres();
const canvas = renderer.domElement;
/** The canvas with the signs over it. The mouse is still over the city when it is on a sign. */
let city: HTMLElement = canvas;
const camera = shallowRef<PerspectiveCamera | null>(null);

const KEYS: Record<string, Partial<RigInput>> = {
  KeyW: { forward: 1 },
  ArrowUp: { forward: 1 },
  KeyS: { forward: -1 },
  ArrowDown: { forward: -1 },
  KeyD: { right: 1 },
  ArrowRight: { right: 1 },
  KeyA: { right: -1 },
  ArrowLeft: { right: -1 },
  KeyQ: { spin: -1 },
  KeyE: { spin: 1 },
};

/** A mouse wheel notch is about 100 px, or 3 lines. Trackpads send many small steps. */
const WHEEL_PX_PER_NOTCH = 100;
const WHEEL_PX_PER_LINE = 33;
/** A background tab returns with one very long frame. */
const MAX_FRAME_SECONDS = 0.1;
/** A press that moves less than this many pixels is a click and does not move the map. */
const DRAG_PX = 6;

const held = new Set<string>();
/** Mouse position in canvas pixels while it is over the city. Touch never sets it. */
let hover: { x: number; y: number } | null = null;
let over = false;
let press: { pointer: number; x: number; y: number; nx: number; ny: number } | null = null;
/** The ground point a drag holds. */
let grabbed: { x: number; z: number } | null = null;

/**
 * False from the start of a flight until the mouse has been away from the edge. The
 * close button of a panel is near the edge, and closing must not start a scroll.
 */
let edges_on = true;
let shot_changed = props.shot !== null;
/** The canvas size of the last frame, for framing the shot again after a resize. */
let framed = { width: 0, height: 0 };

function screenPoint(event: PointerEvent): { x: number; y: number; nx: number; ny: number } {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  return { x, y, nx: (x / box.width) * 2 - 1, ny: 1 - (y / box.height) * 2 };
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 || press !== null) return;
  press = { pointer: event.pointerId, ...screenPoint(event) };
  canvas.setPointerCapture(event.pointerId);
}

function onPointerMove(event: PointerEvent) {
  over = true;
  const { x, y, nx, ny } = screenPoint(event);
  hover = event.pointerType === "mouse" ? { x, y } : null;
  if (hover && !nearEdge(hover)) edges_on = true;
  if (press?.pointer !== event.pointerId) return;
  if (!grabbed && Math.hypot(x - press.x, y - press.y) >= DRAG_PX) {
    grabbed = groundAt(props.rig.view, sizes.aspectRatio.value, press.nx, press.ny);
    canvas.style.cursor = "grabbing";
  }
  if (grabbed) dragTo(props.rig, grabbed, sizes.aspectRatio.value, nx, ny);
}

function nearEdge({ x, y }: { x: number; y: number }): boolean {
  const { right, forward } = edgeScroll(x, y, sizes.width.value, sizes.height.value);
  return right !== 0 || forward !== 0;
}

function onPointerEnd(event: PointerEvent) {
  if (event.pointerId !== press?.pointer) return;
  if (event.type === "pointerup" && !grabbed) emit("tap", press.nx, press.ny, sizes.aspectRatio.value);
  press = null;
  grabbed = null;
  canvas.style.cursor = "";
}

function onPointerLeave() {
  over = false;
  hover = null;
  held.clear();
}

function onWheel(event: WheelEvent) {
  event.preventDefault();
  const px = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * WHEEL_PX_PER_LINE;
  zoomBy(props.rig, px / WHEEL_PX_PER_NOTCH);
}

function onKeyDown(event: KeyboardEvent) {
  if (!over || !KEYS[event.code] || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  held.add(event.code);
}

function onKeyUp(event: KeyboardEvent) {
  held.delete(event.code);
}

function readInput(): RigInput {
  const input: RigInput = { right: 0, forward: 0, spin: 0 };
  // Not beside a panel: it covers one edge, and the building must stay in view.
  if (hover && edges_on && !props.shot) Object.assign(input, edgeScroll(hover.x, hover.y, sizes.width.value, sizes.height.value));
  for (const code of held) {
    input.right += KEYS[code].right ?? 0;
    input.forward += KEYS[code].forward ?? 0;
    input.spin += KEYS[code].spin ?? 0;
  }
  return input;
}

function applyRig(cam: PerspectiveCamera) {
  const { view } = props.rig;
  const { distance, fov } = lensAt(view.zoom);
  cam.position.set(...eyeAt(view));
  cam.lookAt(view.x, 0, view.z);
  cam.aspect = sizes.aspectRatio.value;
  cam.fov = (verticalFov(fov, cam.aspect) * 180) / Math.PI;
  // Keep the depth range tight around the town. A long lens needs the precision.
  cam.near = Math.max(0.5, distance - 90);
  cam.far = distance + 260;
  cam.updateProjectionMatrix();
}

/** Start a flight when a panel opened or closed. Runs in the loop, where the canvas has its size. */
function followShot() {
  const width = sizes.width.value;
  const height = sizes.height.value;
  if (!width || !height) return;
  const first = framed.width === 0;
  const resized = framed.width !== width || framed.height !== height;
  framed = { width, height };

  const { rig, shot } = props;
  if (shot && (shot_changed || (resized && !rig.steered))) {
    // The size also changes on every frame of a window drag, so do not fly for that.
    const jump = first || !shot_changed || prefersStill();
    visit(rig, frameShot(shot, width, height, PANEL_WIDTH + PANEL_MARGIN), jump);
  } else if (shot_changed) {
    leave(rig, prefersStill());
  }
  if (shot_changed) edges_on = false;
  shot_changed = false;
}

watch(() => props.shot, () => (shot_changed = true));

useLoop().onBeforeRender(({ delta }) => {
  if (!camera.value) return;
  followShot();
  stepRig(props.rig, readInput(), Math.min(delta, MAX_FRAME_SECONDS), grabbed !== null);
  applyRig(camera.value);
  emit("moved", sizes.width.value, sizes.height.value);
});

const release = () => held.clear();

onMounted(() => {
  canvas.style.touchAction = "none";
  city = canvas.parentElement ?? canvas;
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerEnd);
  canvas.addEventListener("pointercancel", onPointerEnd);
  city.addEventListener("pointermove", onPointerMove);
  city.addEventListener("pointerleave", onPointerLeave);
  city.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", release);
});

onUnmounted(() => {
  canvas.removeEventListener("pointerdown", onPointerDown);
  canvas.removeEventListener("pointerup", onPointerEnd);
  canvas.removeEventListener("pointercancel", onPointerEnd);
  city.removeEventListener("pointermove", onPointerMove);
  city.removeEventListener("pointerleave", onPointerLeave);
  city.removeEventListener("wheel", onWheel);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("blur", release);
});
</script>

<template>
  <TresPerspectiveCamera ref="camera" />
</template>
