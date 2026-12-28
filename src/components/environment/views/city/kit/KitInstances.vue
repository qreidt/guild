<script setup lang="ts">
import { onUnmounted } from "vue";
import { useLoop } from "@tresjs/core";
import { Color, InstancedBufferAttribute, InstancedMesh, Object3D, type Material } from "three";
import { prefersStill } from "../motion.ts";
import { kitMaterial, toGeometry } from "./KitMesh.vue";
import type { Instance, MeshData } from "./mesh-data.ts";

/**
 * Draws many copies of one shape in a single draw call. The copies are read once,
 * at setup. With `move`, each copy gets a new place every frame, unless the user
 * asks for less motion.
 */
const props = withDefaults(
  defineProps<{
    data: MeshData;
    instances: Instance[];
    move?: (index: number, seconds: number) => Instance;
    material?: Material;
    castShadow?: boolean;
    receiveShadow?: boolean;
  }>(),
  { move: undefined, material: undefined, castShadow: true, receiveShadow: true },
);

const own_material = props.material ? null : kitMaterial(props.data);
const mesh = new InstancedMesh(toGeometry(props.data), props.material ?? own_material ?? undefined, props.instances.length);
mesh.castShadow = props.castShadow;
mesh.receiveShadow = props.receiveShadow;

const place = new Object3D();
const color = new Color();
function put(it: Instance, i: number) {
  place.position.set(it.x, it.y ?? 0, it.z);
  place.rotation.set(0, it.rotationY ?? 0, it.lean ?? 0);
  place.scale.setScalar(it.scale ?? 1);
  place.updateMatrix();
  mesh.setMatrixAt(i, place.matrix);
}

props.instances.forEach((it, i) => {
  put(it, i);
  if (it.color) mesh.setColorAt(i, color.set(it.color));
});
mesh.computeBoundingSphere();
if (props.data.glow) {
  mesh.geometry.setAttribute("lamp", new InstancedBufferAttribute(Float32Array.from(props.instances, (it) => it.lamp ?? 0), 1));
}

const { move } = props;
if (move) {
  // The bounds above belong to the first frame only.
  mesh.frustumCulled = false;
  useLoop().onBeforeRender(({ elapsed }) => {
    if (prefersStill()) return;
    for (let i = 0; i < mesh.count; i++) put(move(i, elapsed), i);
    mesh.instanceMatrix.needsUpdate = true;
  });
}

onUnmounted(() => {
  mesh.geometry.dispose();
  mesh.dispose();
  own_material?.dispose();
});
</script>

<template>
  <primitive :object="mesh" />
</template>
