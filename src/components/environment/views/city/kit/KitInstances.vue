<script setup lang="ts">
import { onUnmounted } from "vue";
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, type Material } from "three";
import { toGeometry } from "./KitMesh.vue";
import type { Instance, MeshData } from "./mesh-data.ts";

/** Draws many copies of one shape in a single draw call. The copies are read once, at setup. */
const props = withDefaults(
  defineProps<{
    data: MeshData;
    instances: Instance[];
    material?: Material;
    castShadow?: boolean;
    receiveShadow?: boolean;
  }>(),
  { material: undefined, castShadow: true, receiveShadow: true },
);

const own_material = props.material ? null : new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
const mesh = new InstancedMesh(toGeometry(props.data), props.material ?? own_material ?? undefined, props.instances.length);
mesh.castShadow = props.castShadow;
mesh.receiveShadow = props.receiveShadow;

const place = new Object3D();
const color = new Color();
props.instances.forEach((it, i) => {
  place.position.set(it.x, it.y ?? 0, it.z);
  place.rotation.y = it.rotationY ?? 0;
  place.scale.setScalar(it.scale ?? 1);
  place.updateMatrix();
  mesh.setMatrixAt(i, place.matrix);
  if (it.color) mesh.setColorAt(i, color.set(it.color));
});
mesh.computeBoundingSphere();

onUnmounted(() => {
  mesh.geometry.dispose();
  mesh.dispose();
  own_material?.dispose();
});
</script>

<template>
  <primitive :object="mesh" />
</template>
