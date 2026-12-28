<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
// First, as in `App.vue`: the engine's files import each other, and only this order works.
import "../game/controllers/GameController.ts";
import { BuildingID } from "../game/city/buildings/common/Building.ts";
import { COIN, ITEM_SHAPES, SACK } from "../components/environment/views/city/kit/items.ts";
import { toGeometry } from "../components/environment/views/city/kit/KitMesh.vue";
import { LANDMARKS } from "../components/environment/views/city/kit/landmarks.ts";
import type { MeshData } from "../components/environment/views/city/kit/mesh-data.ts";
import { PORTRAITS } from "../components/environment/views/city/kit/portraits.ts";
import { PALETTE } from "../components/environment/views/city/palette.ts";

/**
 * A page for developers, not part of the build: `/guild/icons.html` on the dev server.
 *
 * It draws the shapes in `kit/items.ts` and `kit/portraits.ts`, and the main buildings,
 * under the city's sun. "Save" writes them as image files, which the panels show. The
 * panels cannot draw the shapes themselves, because `three` loads later than they do.
 */

interface Angle {
  /** Size of the image in pixels. */
  size: number;
  yaw: number;
  pitch: number;
}

const ITEM: Angle = { size: 128, yaw: Math.PI / 4, pitch: 0.62 };
const PERSON: Angle = { size: 192, yaw: 0.32, pitch: 0.2 };
const BUILDING: Angle = { size: 160, yaw: Math.PI / 4, pitch: 0.68 };
const QUALITY = 0.9;
/** Draw larger and shrink, for smooth edges. */
const OVERSAMPLE = 3;

const TO_SUN = new Vector3(-34, 46, 52).normalize();

const pictures = ref<{ path: string; url: string; blob: Blob }[]>([]);
const message = ref("");

const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.setClearColor(0, 0);

/** A camera that fits the shape exactly, seen from `yaw` and `pitch`. */
function fit(geometry: BufferGeometry, center: Vector3, radius: number, { yaw, pitch }: Angle): OrthographicCamera {
  const flat = Math.cos(pitch);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, radius * 20);
  camera.position.set(Math.sin(yaw) * flat, Math.sin(pitch), Math.cos(yaw) * flat).multiplyScalar(radius * 8).add(center);
  camera.lookAt(center);
  camera.updateMatrixWorld();

  const seen = geometry.clone().applyMatrix4(camera.matrixWorldInverse);
  seen.computeBoundingBox();
  const { min, max } = seen.boundingBox!;
  seen.dispose();

  const half = (Math.max(max.x - min.x, max.y - min.y) / 2) * 1.05;
  const [x, y] = [(min.x + max.x) / 2, (min.y + max.y) / 2];
  Object.assign(camera, { left: x - half, right: x + half, top: y + half, bottom: y - half });
  camera.updateProjectionMatrix();
  return camera;
}

function draw(data: MeshData, angle: Angle): Promise<Blob> {
  const geometry = toGeometry(data);
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  geometry.computeBoundingSphere();
  const { center, radius } = geometry.boundingSphere!;

  const sun = new DirectionalLight(PALETTE.light.day.sun, 3.1);
  sun.position.copy(center).addScaledVector(TO_SUN, radius * 4);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = radius * 0.012;
  const reach = radius * 1.1;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.01, far: radius * 8 });

  const scene = new Scene();
  scene.add(mesh, sun, sun.target);
  scene.add(new AmbientLight("#ffffff", 0.3), new HemisphereLight(PALETTE.light.day.sky, "#b9b08f", 1.45));

  renderer.setSize(angle.size * OVERSAMPLE, angle.size * OVERSAMPLE, false);
  renderer.render(scene, fit(geometry, center, radius, angle));
  geometry.dispose();
  material.dispose();
  sun.dispose();

  const out = document.createElement("canvas");
  out.width = out.height = angle.size;
  const context = out.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(renderer.domElement, 0, 0, angle.size, angle.size);
  return new Promise((done, fail) => {
    out.toBlob((blob) => (blob ? done(blob) : fail(new Error("no image"))), "image/webp", QUALITY);
  });
}

async function drawAll() {
  const jobs: [string, MeshData, Angle][] = [
    ["coin", COIN, { ...ITEM, pitch: 0.3 }],
    ["sack", SACK, ITEM],
    ...Object.entries(ITEM_SHAPES).map(([id, data]): [string, MeshData, Angle] => [`items/${id}`, data, ITEM]),
    ...Object.entries(PORTRAITS).map(([name, data]): [string, MeshData, Angle] => [`people/${name}`, data, PERSON]),
    ...Object.entries(LANDMARKS).map(([id, data]): [string, MeshData, Angle] => {
      // The mine's way in faces straight ahead, so turn less to look into it.
      return [`buildings/${id}`, data, id === BuildingID.IronMine ? { ...BUILDING, yaw: 0.6 } : BUILDING];
    }),
  ];
  for (const [path, data, angle] of jobs) {
    const blob = await draw(data, angle);
    pictures.value.push({ path: `${path}.webp`, url: URL.createObjectURL(blob), blob });
  }
}

/** Write every picture under `root`, replacing files with the same name. */
async function saveTo(root: FileSystemDirectoryHandle) {
  for (const { path, blob } of pictures.value) {
    const [name, ...folders] = path.split("/").reverse();
    let folder = root;
    for (const part of folders) folder = await folder.getDirectoryHandle(part, { create: true });
    const file = await (await folder.getFileHandle(name, { create: true })).createWritable();
    await file.write(blob);
    await file.close();
  }
  message.value = `Saved ${pictures.value.length} pictures.`;
}

async function save() {
  // Only Chromium has this picker, and TypeScript does not know it yet.
  const pick = (window as { showDirectoryPicker?: (o: object) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
  if (!pick) {
    message.value = "This browser cannot save to a folder. Use Chrome or Edge.";
    return;
  }
  try {
    await saveTo(await pick({ mode: "readwrite" }));
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    throw error;
  }
}

onMounted(drawAll);
defineExpose({ pictures, saveTo });
</script>

<template>
  <main class="min-h-screen bg-[#f7ebcf] p-6 text-[#42241a]">
    <h1 class="text-2xl font-bold">Pictures for the panels</h1>
    <p class="mt-1">
      Drawn from <code>kit/items.ts</code>, <code>kit/portraits.ts</code> and <code>kit/landmarks.ts</code>. Save them
      into <code>src/assets/pictures</code>.
    </p>
    <button class="my-4 cursor-pointer rounded-xl bg-[#e2b650] px-4 py-2 font-bold" @click="save">Save</button>
    <span class="ml-3">{{ message }}</span>
    <ul class="flex flex-wrap gap-3">
      <li v-for="p in pictures" :key="p.path" class="w-32 rounded-xl bg-[#ecdab4] p-2 text-center text-xs break-words">
        <img :src="p.url" alt="" class="mx-auto size-24" />
        {{ p.path }}
      </li>
    </ul>
  </main>
</template>
