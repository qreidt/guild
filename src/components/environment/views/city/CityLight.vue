<script setup lang="ts">
import { onMounted, shallowRef } from "vue";
import { useLoop, useTres } from "@tresjs/core";
import { Vector3, type AmbientLight, type DirectionalLight, type HemisphereLight } from "three";
import { viewRadius, type CameraRig } from "./camera-rig.ts";
import { moveSky, type Clock, type Sky } from "./daylight.ts";
import { LAMPS } from "./kit/KitMesh.vue";
import { prefersStill } from "./motion.ts";

/**
 * The light over the city, which follows the game's clock (`daylight.ts`). By day that is a
 * warm sun low on the left of the start view, and a sky fill that is pale blue from above and
 * teal from below, so shadows read teal and not black. At night the same light is the moon.
 *
 * It moves the `sky` on before each frame, and the rest of the city reads it there.
 *
 * The shadow area follows the camera and fits what it sees, which keeps shadows
 * sharp close up and complete from far away.
 */
const props = defineProps<{ rig: CameraRig; clock: Clock; sky: Sky }>();

const { sizes } = useTres();
const sun = shallowRef<DirectionalLight | null>(null);
const fill = shallowRef<HemisphereLight | null>(null);
const ambient = shallowRef<AmbientLight | null>(null);

const SHADOW_PX = 4096;
/** Room past the view for buildings whose shadow falls into it. */
const SHADOW_MARGIN = 9;
/** The shadow area grows in steps of this factor, so a zoom does not make every edge crawl. */
const SHADOW_STEP = 1.15;

const toSun = new Vector3();
const right = new Vector3();
const up = new Vector3();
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

/** Give the lights the colors, strengths and direction of this moment. */
function shine(light: DirectionalLight) {
  const now = props.sky.light;
  light.color.setRGB(...now.sun);
  light.intensity = now.sunStrength;
  toSun.set(...now.toSun);
  right.set(0, 1, 0).cross(toSun).normalize();
  up.copy(toSun).cross(right);

  if (fill.value) {
    fill.value.color.setRGB(...now.sky);
    fill.value.groundColor.setRGB(...now.ground);
    fill.value.intensity = now.skyStrength;
  }
  if (ambient.value) ambient.value.intensity = now.ambient;
  LAMPS.value = now.lamps;
}

useLoop().onBeforeRender(({ delta }) => {
  moveSky(props.sky, props.clock, delta * 1000, prefersStill());
  const light = sun.value;
  if (!light) return;
  shine(light);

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
  <TresAmbientLight ref="ambient" />
  <TresHemisphereLight ref="fill" />
  <TresDirectionalLight ref="sun" />
</template>
