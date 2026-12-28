<script lang="ts">
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial } from "three";
import { PALETTE } from "../palette.ts";
import type { MeshData } from "./mesh-data.ts";

/** Wraps plain arrays in a `three` geometry. The caller disposes it. */
export function toGeometry(data: MeshData): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(data.position, 3));
  geometry.setAttribute("normal", new BufferAttribute(data.normal, 3));
  if (data.color) geometry.setAttribute("color", new BufferAttribute(data.color, 3));
  if (data.glow) geometry.setAttribute("glow", new BufferAttribute(data.glow, 1));
  if (data.uv) geometry.setAttribute("uv", new BufferAttribute(data.uv, 2));
  if (data.index) geometry.setIndex(new BufferAttribute(data.index, 1));
  return geometry;
}

/** How lit the lamps are, from 0 to 1. All shaders share it, and `CityLight.vue` sets it. */
export const LAMPS = { value: 0 };

/**
 * GLSL for how lit something is: `lamp` is when it begins (`Instance.lamp`). The windows and the
 * pools of light both use it, so they light up together.
 */
export const LIT_GLSL = "smoothstep(lamp, lamp + 0.25, uLamps)";

const glow_color = { value: new Color(PALETTE.lampWindow).multiplyScalar(1.15) };

/**
 * The matte, vertex-colored material that every building uses. The parts marked with `glow`
 * shine while the lamps are lit, in the same draw call. The caller disposes it.
 */
export function kitMaterial(data: MeshData): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  if (!data.glow) return material;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLamps = LAMPS;
    shader.uniforms.uGlow = glow_color;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        uniform float uLamps;
        attribute float glow;
        #ifdef USE_INSTANCING
          attribute float lamp;
        #else
          const float lamp = 0.0;
        #endif
        varying float vGlow;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vGlow = glow * ${LIT_GLSL};`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 uGlow;
        varying float vGlow;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += vGlow * uGlow;`);
  };
  return material;
}
</script>

<script setup lang="ts">
import { onUnmounted } from "vue";
import { Mesh, type Material } from "three";

/**
 * Draws plain-array geometry as one mesh. Without a `material` it gets a `kitMaterial`
 * of its own. The parent disposes a material it passes in. Data is read once, at setup.
 */
const props = withDefaults(
  defineProps<{ data: MeshData; material?: Material; castShadow?: boolean; receiveShadow?: boolean }>(),
  { material: undefined, castShadow: true, receiveShadow: true },
);

const own_material = props.material ? null : kitMaterial(props.data);
const mesh = new Mesh(toGeometry(props.data), props.material ?? own_material ?? undefined);
mesh.castShadow = props.castShadow;
mesh.receiveShadow = props.receiveShadow;

onUnmounted(() => {
  mesh.geometry.dispose();
  own_material?.dispose();
});
</script>

<template>
  <primitive :object="mesh" />
</template>
