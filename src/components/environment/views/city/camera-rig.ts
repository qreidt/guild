/**
 * Camera math for the 3D city: a long lens on an arm that points at the ground,
 * with Cropout's values. Pure data and logic, no Vue and no `three`, so
 * `npm test` covers it. `CityCameraRig.vue` reads the input and moves the camera.
 *
 * One world unit equals 200 Unreal units. Angles are in radians.
 * Design: `.specs/.cycles/cropout-city-look/plan.md`, task 1.
 */

/** Where the camera looks on the ground, its heading, and its zoom. */
export interface Pose {
    x: number;
    z: number;
    /** The eye sits toward `(sin yaw, cos yaw)` from the target, so 0 looks east, along -z. */
    yaw: number;
    /** Cropout's scale: 0 is its closest view and 1 its farthest. Ours runs `ZOOM_MIN` to `ZOOM_MAX`. */
    zoom: number;
}

export interface CameraRig {
    /** What the camera shows this frame. */
    view: Pose;
    /** Where the input wants it. `view` eases toward it. */
    goal: Pose;
}

export interface Lens {
    distance: number;
    pitch: number;
    /** Horizontal, as in Unreal. See `verticalFov`. */
    fov: number;
    /** World units per second. */
    panSpeed: number;
}

/** Held input, each from -1 to 1. */
export interface RigInput {
    right: number;
    forward: number;
    spin: number;
}

export const ZOOM_START = 0.5;
/** Cropout goes to 0, which puts the eye 2.6 units up, lower than our roofs. This keeps it at 5.5. */
export const ZOOM_MIN = 0.15;
export const ZOOM_MAX = 1.6;
/** Centre of the town, farms, mill and mine. The map limit is measured from here. */
export const MAP_CENTER = { x: -17, z: 12 };
/** Width in pixels of the strip along the canvas edge that scrolls the map. */
export const EDGE_PX = 50;

const DEG = Math.PI / 180;
const DISTANCE = [4, 200] as const;
const PITCH = [40 * DEG, 55 * DEG] as const;
const FOV = [20 * DEG, 15 * DEG] as const;
const PAN_SPEED = [5, 30] as const;

/** Cropout's is 45. Ours reaches from the mine to the far corner of the town. */
const LIMIT = 49;
const LIMIT_AT_MAX = 12;
/** Depth of the band past the limit where the push back grows to full pan speed. */
const LIMIT_BAND = 25;

const ZOOM_PER_NOTCH = 0.04;
const SPIN_SPEED = 1.6;
const EASE = 9;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function createRig(): CameraRig {
    const start: Pose = { x: 2, z: 3, yaw: Math.PI / 4, zoom: ZOOM_START };
    return { view: { ...start }, goal: { ...start } };
}

/**
 * Zoom 0 to 1 is Cropout's range. Past 1 only distance and pan speed grow, and
 * tilt and field of view hold, so the look does not change. The real `C_Zoom`
 * curve is a binary asset we have not read. `zoom²` is matched by eye.
 */
export function lensAt(zoom: number): Lens {
    const a = zoom * zoom;
    const held = Math.min(a, 1);
    return {
        distance: lerp(...DISTANCE, a),
        pitch: lerp(...PITCH, held),
        fov: lerp(...FOV, held),
        panSpeed: lerp(...PAN_SPEED, a),
    };
}

/**
 * Unreal's field of view is horizontal and `three`'s is vertical. The aspect is
 * clamped so a tall window does not see the sky and a wide one still sees a town.
 */
export function verticalFov(fov: number, aspect: number): number {
    return 2 * Math.atan(Math.tan(fov / 2) / clamp(aspect, 1.25, 1.9));
}

/** World position of the camera. It looks at `(x, 0, z)`. */
export function eyeAt(pose: Pose): [number, number, number] {
    const { distance, pitch } = lensAt(pose.zoom);
    const flat = Math.cos(pitch) * distance;
    return [pose.x + Math.sin(pose.yaw) * flat, Math.sin(pitch) * distance, pose.z + Math.cos(pose.yaw) * flat];
}

/**
 * Ground point under a screen point, or the point `height` above the ground. `nx`
 * and `ny` run from -1 to 1, with `ny` up. Null when the ray never comes down.
 */
export function groundAt(
    pose: Pose,
    aspect: number,
    nx: number,
    ny: number,
    height = 0,
): { x: number; z: number } | null {
    const { pitch, fov } = lensAt(pose.zoom);
    const tanV = Math.tan(verticalFov(fov, aspect) / 2);
    const right = nx * tanV * aspect;
    const up = ny * tanV;
    const down = Math.sin(pitch) - up * Math.cos(pitch);
    if (down <= 1e-6) return null;

    const [ex, ey, ez] = eyeAt(pose);
    const t = (ey - height) / down;
    const forward = (Math.cos(pitch) + up * Math.sin(pitch)) * t;
    const [dx, dz] = onGround(pose.yaw, right * t, forward);
    return { x: ex + dx, z: ez + dz };
}

/** Distance from the target to the farthest ground point on screen. */
export function viewRadius(pose: Pose, aspect: number): number {
    const corner = groundAt(pose, aspect, 1, 1);
    // The top corners are farthest, since the camera looks down at the ground at a slant.
    return corner ? Math.hypot(corner.x - pose.x, corner.z - pose.z) : 0;
}

/** Turn screen-right and screen-forward into a world `(x, z)` step. */
function onGround(yaw: number, right: number, forward: number): [number, number] {
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    return [c * right - s * forward, -s * right - c * forward];
}

/** How far the target may go from `MAP_CENTER`. It tightens past zoom 1 to keep the town in view. */
export function mapLimit(zoom: number): { limit: number; band: number } {
    const limit = lerp(LIMIT, LIMIT_AT_MAX, clamp((zoom - 1) / (ZOOM_MAX - 1), 0, 1));
    return { limit, band: (LIMIT_BAND * limit) / LIMIT };
}

/** Hard stop at the far side of the push-back band. */
function stopAtBand(pose: Pose, zoom: number): void {
    const { limit, band } = mapLimit(zoom);
    const dx = pose.x - MAP_CENTER.x;
    const dz = pose.z - MAP_CENTER.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= limit + band) return;
    pose.x = MAP_CENTER.x + (dx / dist) * (limit + band);
    pose.z = MAP_CENTER.z + (dz / dist) * (limit + band);
}

/** Push toward the centre. It matches the pan speed at the far side of the band. */
function pushBack(goal: Pose, zoom: number, panSpeed: number, dt: number): void {
    const { limit, band } = mapLimit(zoom);
    const dx = goal.x - MAP_CENTER.x;
    const dz = goal.z - MAP_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const over = dist - limit;
    if (over <= 0) return;
    const step = Math.min(over, (over / band) * panSpeed * dt);
    goal.x -= (dx / dist) * step;
    goal.z -= (dz / dist) * step;
}

/** Wheel up zooms in. One notch of a mouse wheel is 1. */
export function zoomBy(rig: CameraRig, notches: number): void {
    rig.goal.zoom = clamp(rig.goal.zoom + notches * ZOOM_PER_NOTCH, ZOOM_MIN, ZOOM_MAX);
}

/** Move the map so the ground point `grabbed` stays under the pointer. */
export function dragTo(
    rig: CameraRig,
    grabbed: { x: number; z: number },
    aspect: number,
    nx: number,
    ny: number,
): void {
    const now = groundAt(rig.view, aspect, nx, ny);
    if (!now) return;
    rig.view.x += grabbed.x - now.x;
    rig.view.z += grabbed.z - now.z;
    stopAtBand(rig.view, rig.view.zoom);
    rig.goal.x = rig.view.x;
    rig.goal.z = rig.view.z;
}

/** Pan input from a pointer at `(px, py)` in a `w×h` canvas. It ramps up toward the edge. */
export function edgeScroll(px: number, py: number, w: number, h: number): { right: number; forward: number } {
    const ramp = (distance: number): number => clamp(1 - distance / EDGE_PX, 0, 1);
    return { right: ramp(w - px) - ramp(px), forward: ramp(py) - ramp(h - py) };
}

/** Advance one frame. While `dragging`, the pointer owns the position. */
export function stepRig(rig: CameraRig, input: RigInput, dt: number, dragging = false): void {
    const { view, goal } = rig;
    const { panSpeed } = lensAt(view.zoom);

    goal.yaw += clamp(input.spin, -1, 1) * SPIN_SPEED * dt;
    if (!dragging) {
        const length = Math.max(1, Math.hypot(input.right, input.forward));
        const reach = (panSpeed * dt) / length;
        const [dx, dz] = onGround(view.yaw, input.right * reach, input.forward * reach);
        goal.x += dx;
        goal.z += dz;
        pushBack(goal, view.zoom, panSpeed, dt);
    }

    const k = 1 - Math.exp(-dt * EASE);
    view.zoom = lerp(view.zoom, goal.zoom, k);
    view.yaw = lerp(view.yaw, goal.yaw, k);
    stopAtBand(goal, view.zoom);
    view.x = lerp(view.x, goal.x, k);
    view.z = lerp(view.z, goal.z, k);
    stopAtBand(view, view.zoom);
}
