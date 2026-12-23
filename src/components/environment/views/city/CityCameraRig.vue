<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from "vue";
import { useLoop, useTres } from "@tresjs/core";
import type { PerspectiveCamera } from "three";
import {
  dragTo,
  edgeScroll,
  eyeAt,
  groundAt,
  lensAt,
  stepRig,
  verticalFov,
  zoomBy,
  type CameraRig,
  type RigInput,
} from "./camera-rig.ts";

/**
 * The city camera. It turns wheel, drag, keys and edge scroll into rig input and
 * copies the rig to the `three` camera each frame. The math is in `camera-rig.ts`.
 *
 * The wheel and the keys act only while the pointer is over the canvas, so the
 * rest of the page keeps its own scrolling and typing.
 */
const props = defineProps<{ rig: CameraRig }>();

const { renderer, sizes } = useTres();
const canvas = renderer.domElement;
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

const held = new Set<string>();
/** Mouse position in canvas pixels while it is over the canvas. Touch never sets it. */
let hover: { x: number; y: number } | null = null;
let over = false;
let grabbed: { x: number; z: number } | null = null;
let grabbing_pointer: number | null = null;

function screenPoint(event: PointerEvent): { x: number; y: number; nx: number; ny: number } {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  return { x, y, nx: (x / box.width) * 2 - 1, ny: 1 - (y / box.height) * 2 };
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 || grabbing_pointer !== null) return;
  const { nx, ny } = screenPoint(event);
  grabbed = groundAt(props.rig.view, sizes.aspectRatio.value, nx, ny);
  if (!grabbed) return;
  grabbing_pointer = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = "grabbing";
}

function onPointerMove(event: PointerEvent) {
  over = true;
  const { x, y, nx, ny } = screenPoint(event);
  hover = event.pointerType === "mouse" ? { x, y } : null;
  if (grabbed && event.pointerId === grabbing_pointer) {
    dragTo(props.rig, grabbed, sizes.aspectRatio.value, nx, ny);
  }
}

function onPointerEnd(event: PointerEvent) {
  if (event.pointerId !== grabbing_pointer) return;
  grabbed = null;
  grabbing_pointer = null;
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
  if (hover) Object.assign(input, edgeScroll(hover.x, hover.y, sizes.width.value, sizes.height.value));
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

useLoop().onBeforeRender(({ delta }) => {
  if (!camera.value) return;
  stepRig(props.rig, readInput(), Math.min(delta, MAX_FRAME_SECONDS), grabbed !== null);
  applyRig(camera.value);
});

const release = () => held.clear();

onMounted(() => {
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerEnd);
  canvas.addEventListener("pointercancel", onPointerEnd);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", release);
});

onUnmounted(() => {
  canvas.removeEventListener("pointerdown", onPointerDown);
  canvas.removeEventListener("pointermove", onPointerMove);
  canvas.removeEventListener("pointerup", onPointerEnd);
  canvas.removeEventListener("pointercancel", onPointerEnd);
  canvas.removeEventListener("pointerleave", onPointerLeave);
  canvas.removeEventListener("wheel", onWheel);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("blur", release);
});
</script>

<template>
  <TresPerspectiveCamera ref="camera" />
</template>
