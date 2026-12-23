<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from "vue";
import { useLoop, useTres } from "@tresjs/core";
import type { Mesh } from "three";
import { groundAt, type CameraRig } from "./camera-rig.ts";
import { plotUnder } from "./cursor.ts";
import { prefersStill } from "./motion.ts";
import type { Vec2 } from "./town-layout.ts";

/**
 * A white ring on the ground under the mouse. Over one of `plots` it moves to the
 * building and widens around it, and the mouse shows that a click works. It draws on
 * top of everything, so a roof never hides it.
 */
const props = defineProps<{ rig: CameraRig; plots: readonly Vec2[] }>();

const RADIUS = 0.85;
const RADIUS_ON_PLOT = 3.9;
const EASE = 9;

const { renderer, sizes } = useTres();
const canvas = renderer.domElement;
const ring = shallowRef<Mesh | null>(null);
let pointer: { nx: number; ny: number } | null = null;
let radius = RADIUS;

function onPointerMove(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  const box = canvas.getBoundingClientRect();
  pointer = {
    nx: ((event.clientX - box.left) / box.width) * 2 - 1,
    ny: 1 - ((event.clientY - box.top) / box.height) * 2,
  };
}

function onPointerLeave() {
  pointer = null;
}

/** The camera rig shows "grabbing" during a drag. */
function setCursor(cursor: "pointer" | "") {
  if (canvas.style.cursor !== "grabbing") canvas.style.cursor = cursor;
}

// The camera moves under a resting mouse, so this looks again every frame.
useLoop().onBeforeRender(({ delta, elapsed }) => {
  const mesh = ring.value;
  if (!mesh) return;
  const aspect = sizes.aspectRatio.value;
  const ground = pointer && groundAt(props.rig.view, aspect, pointer.nx, pointer.ny);
  if (!pointer || !ground) {
    mesh.visible = false;
    setCursor("");
    return;
  }
  const plot = plotUnder(props.rig.view, aspect, pointer.nx, pointer.ny, props.plots);
  const [x, z] = plot ?? [ground.x, ground.z];
  setCursor(plot ? "pointer" : "");
  const still = prefersStill();
  // Jump to the mouse when it comes back to the canvas. Glide the rest of the time.
  const k = still || !mesh.visible ? 1 : 1 - Math.exp(-delta * EASE);
  mesh.visible = true;
  mesh.position.x += (x - mesh.position.x) * k;
  mesh.position.z += (z - mesh.position.z) * k;
  radius += ((plot ? RADIUS_ON_PLOT : RADIUS) - radius) * k;
  mesh.scale.setScalar(radius + (still ? 0 : Math.sin(elapsed * 4) * 0.03));
});

onMounted(() => {
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);
});

onUnmounted(() => {
  canvas.removeEventListener("pointermove", onPointerMove);
  canvas.removeEventListener("pointerleave", onPointerLeave);
});
</script>

<template>
  <TresMesh ref="ring" :position-y="0.12" :rotation-x="-Math.PI / 2" :render-order="9" :visible="false">
    <TresRingGeometry :args="[0.86, 1, 48]" />
    <TresMeshBasicMaterial color="#ffffff" transparent :opacity="0.92" :depth-test="false" />
  </TresMesh>
</template>
