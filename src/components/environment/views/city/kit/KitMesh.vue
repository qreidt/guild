<script lang="ts">
import { BufferAttribute, BufferGeometry } from "three";
import type { MeshData } from "./mesh-data.ts";

/** Wraps plain arrays in a `three` geometry. The caller disposes it. */
export function toGeometry(data: MeshData): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(data.position, 3));
  geometry.setAttribute("normal", new BufferAttribute(data.normal, 3));
  if (data.color) geometry.setAttribute("color", new BufferAttribute(data.color, 3));
  if (data.uv) geometry.setAttribute("uv", new BufferAttribute(data.uv, 2));
  if (data.index) geometry.setIndex(new BufferAttribute(data.index, 1));
  return geometry;
}
</script>

<script setup lang="ts">
import { onUnmounted } from "vue";
import { Mesh, MeshStandardMaterial, type Material } from "three";

/**
 * Draws plain-array geometry as one mesh. Without a `material` it gets the matte,
 * vertex-colored one that every building uses. The parent disposes a material it
 * passes in. Data is read once, at setup.
 */
const props = withDefaults(
  defineProps<{ data: MeshData; material?: Material; castShadow?: boolean; receiveShadow?: boolean }>(),
  { material: undefined, castShadow: true, receiveShadow: true },
);

const own_material = props.material ? null : new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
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
