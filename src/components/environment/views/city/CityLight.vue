<script setup lang="ts">
import { onMounted, shallowRef } from "vue";
import { useLoop, useTres } from "@tresjs/core";
import { Vector3, type DirectionalLight } from "three";
import { viewRadius, type CameraRig } from "./camera-rig.ts";
import { PALETTE } from "./town-layout.ts";

/**
 * A warm sun low on the left of the start view, and a sky fill that is pale blue
 * from above and teal from below, so shadows read teal and not black.
 *
 * The shadow area follows the camera and fits what it sees, which keeps shadows
 * sharp close up and complete from far away.
 */
const props = defineProps<{ rig: CameraRig }>();

const { sizes } = useTres();
const sun = shallowRef<DirectionalLight | null>(null);

const SHADOW_PX = 4096;
/** Room past the view for buildings whose shadow falls into it. */
const SHADOW_MARGIN = 9;
/** The shadow area grows in steps of this factor, so a zoom does not make every edge crawl. */
const SHADOW_STEP = 1.15;

const toSun = new Vector3(-34, 46, 52).normalize();
const right = new Vector3(0, 1, 0).cross(toSun).normalize();
const up = toSun.clone().cross(right);
const target = new Vector3();

/** Round to whole shadow pixels along the light's own axes. Without it, shadow edges shimmer while panning. */
function snap(point: Vector3, texel: number) {
  const across = point.dot(right);
  const along = point.dot(up);
  point.addScaledVector(right, Math.round(across / texel) * texel - across);
  point.addScaledVector(up, Math.round(along / texel) * texel - along);
}

// This runs inside the canvas, where the ref is filled by the time it mounts. The
// old setup sat outside it, ran too early, and never turned shadows on.
onMounted(() => {
  const light = sun.value;
  if (!light) return;
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_PX, SHADOW_PX);
  light.shadow.radius = 3;
  light.shadow.bias = -0.0004;
});

useLoop().onBeforeRender(() => {
  const light = sun.value;
  if (!light) return;
  const { view } = props.rig;
  const seen = viewRadius(view, sizes.aspectRatio.value) + SHADOW_MARGIN;
  const radius = SHADOW_STEP ** Math.ceil(Math.log(seen) / Math.log(SHADOW_STEP));
  const texel = (2 * radius) / SHADOW_PX;
  const reach = radius + 40;

  target.set(view.x, 0, view.z);
  snap(target, texel);
  light.target.position.copy(target);
  light.target.updateMatrixWorld();
  light.position.copy(target).addScaledVector(toSun, reach);
  light.shadow.normalBias = 0.02 + texel;

  const cam = light.shadow.camera;
  if (cam.right === radius) return;
  cam.left = cam.bottom = -radius;
  cam.right = cam.top = radius;
  cam.near = 1;
  cam.far = 2 * reach;
  cam.updateProjectionMatrix();
});
</script>

<template>
  <TresAmbientLight :intensity="0.25" />
  <TresHemisphereLight :args="[PALETTE.skyFill, PALETTE.groundFill, 1.35]" />
  <TresDirectionalLight ref="sun" :intensity="3.1" :color="PALETTE.sun" />
</template>
