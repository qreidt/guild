<script setup lang="ts">
import { onUnmounted } from "vue";
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial } from "three";
import { LAMPS, LIT_GLSL } from "./kit/KitMesh.vue";
import { POOLS } from "./lamps.ts";
import { PALETTE } from "./palette.ts";

/**
 * Lamplight on the ground, all of it in one draw call. It is painted light: a real light at
 * each door would make every surface in the city slower to draw. It is drawn by day too, at no
 * strength, so the first evening does not wait for its shader.
 */

/** Just over the roads, so they do not hide it. */
const POOL_Y = 0.09;

const geometry = new PlaneGeometry(1, 1);
geometry.setAttribute("lamp", new InstancedBufferAttribute(Float32Array.from(POOLS, (p) => p.lamp), 1));

const material = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  uniforms: { uLamps: LAMPS, uColor: { value: new Color(PALETTE.lampPool) } },
  vertexShader: `
    uniform float uLamps;
    attribute float lamp;
    varying vec2 vAt;
    varying float vLit;
    void main() {
      vAt = position.xy * 2.0;
      vLit = ${LIT_GLSL};
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  // Bright at the door, then a long soft edge.
  fragmentShader: `
    uniform vec3 uColor;
    varying vec2 vAt;
    varying float vLit;
    void main() {
      float away = length(vAt);
      float light = away < 0.35 ? mix(1.0, 0.47, away / 0.35) : mix(0.47, 0.0, min(1.0, (away - 0.35) / 0.65));
      gl_FragColor = vec4(uColor * light, 0.42 * vLit);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const mesh = new InstancedMesh(geometry, material, POOLS.length);
const place = new Object3D();
place.rotation.x = -Math.PI / 2;
POOLS.forEach(({ x, z, size }, i) => {
  place.position.set(x, POOL_Y, z);
  place.scale.setScalar(size);
  place.updateMatrix();
  mesh.setMatrixAt(i, place.matrix);
});
mesh.computeBoundingSphere();

onUnmounted(() => {
  geometry.dispose();
  material.dispose();
  mesh.dispose();
});
</script>

<template>
  <primitive :object="mesh" />
</template>
