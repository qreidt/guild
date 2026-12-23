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
    /** A timed move to a building or back. It ends early when the player moves the camera. */
    flight: Flight | null;
    /** True once the player has moved the camera since the last flight began. */
    steered: boolean;
    /** Where the player had the camera before a panel opened. */
    home: Pose | null;
}

interface Flight {
    from: Pose;
    to: Pose;
    /** In seconds. */
    time: number;
    length: number;
    /** Zoom to add halfway, so a long trip rises over the town. */
    lift: number;
}

/** A place to show beside an open panel. */
export interface Shot {
    x: number;
    z: number;
    /** How close to stand when the window is wide enough. */
    zoom: number;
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

/** A shot looks from the same corner as a new game. */
const START_YAW = Math.PI / 4;
/** Room for one building with its chimney, in world units across and up the screen. */
const SHOT_ROOM = 8;
/** A shot puts the foot of the building a little under the middle, which centers its walls and roof. */
const SHOT_NY = -0.2;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function createRig(): CameraRig {
    const start: Pose = { x: 2, z: 3, yaw: START_YAW, zoom: ZOOM_START };
    return { view: { ...start }, goal: { ...start }, flight: null, steered: false, home: null };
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

/**
 * Where a point in the city shows on screen, in the same -1 to 1 range as `groundAt`.
 * Null when it is behind the camera.
 */
export function screenAt(pose: Pose, aspect: number, x: number, y: number, z: number): { nx: number; ny: number } | null {
    const { pitch, fov } = lensAt(pose.zoom);
    const [ex, ey, ez] = eyeAt(pose);
    const s = Math.sin(pose.yaw);
    const c = Math.cos(pose.yaw);
    const [dx, dy, dz] = [x - ex, y - ey, z - ez];
    const ahead = -s * dx - c * dz;
    const depth = Math.cos(pitch) * ahead - Math.sin(pitch) * dy;
    if (depth <= 0) return null;

    const tanV = Math.tan(verticalFov(fov, aspect) / 2);
    return {
        nx: (c * dx - s * dz) / (depth * tanV * aspect),
        ny: (Math.sin(pitch) * ahead + Math.cos(pitch) * dy) / (depth * tanV),
    };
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

/**
 * The pose that shows `shot` in the free part of a `width×height` canvas, whose right
 * side has `covered` pixels under a panel. It stands farther back when the building
 * would not fit.
 */
export function frameShot(shot: Shot, width: number, height: number, covered: number): Pose {
    const aspect = width / height;
    const free = Math.max(1 - covered / width, 0.3);
    let zoom = shot.zoom;
    while (zoom < 1) {
        const { distance, fov } = lensAt(zoom);
        const tall = 2 * distance * Math.tan(verticalFov(fov, aspect) / 2);
        if (Math.min(tall, tall * aspect * free) >= SHOT_ROOM) break;
        zoom += 0.01;
    }
    const pose = { x: shot.x, z: shot.z, yaw: START_YAW, zoom };
    const seen = groundAt(pose, aspect, free - 1, SHOT_NY);
    if (!seen) return pose;
    return { ...pose, x: 2 * shot.x - seen.x, z: 2 * shot.z - seen.z };
}

/** `jump` skips the flight. */
function flyTo(rig: CameraRig, to: Pose, jump: boolean): void {
    const from = { ...rig.view };
    // Turn the short way around.
    const turn = to.yaw - from.yaw;
    const target = { ...to, yaw: from.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) };
    const far = Math.hypot(target.x - from.x, target.z - from.z);
    rig.steered = false;
    rig.flight = {
        from,
        to: target,
        time: 0,
        length: jump ? 0 : clamp(0.8 + far / 60, 0.8, 1.5),
        lift: 0.4 * clamp((far - 12) / 60, 0, 1),
    };
    if (jump) stepFlight(rig, rig.flight, 0);
}

/** Go to `place`, and remember where the player had the camera. */
export function visit(rig: CameraRig, place: Pose, jump = false): void {
    if (!rig.home || rig.steered) rig.home = { ...(rig.flight?.to ?? rig.goal) };
    flyTo(rig, place, jump);
}

/** Go back to where the player had the camera, unless they moved it since. */
export function leave(rig: CameraRig, jump = false): void {
    const { home } = rig;
    rig.home = null;
    if (home && !rig.steered) flyTo(rig, home, jump);
}

function stepFlight(rig: CameraRig, flight: Flight, dt: number): void {
    const { view, goal } = rig;
    const { from, to } = flight;
    flight.time += dt;
    const t = flight.time < flight.length ? flight.time / flight.length : 1;
    const eased = t * t * t * (t * (6 * t - 15) + 10);
    view.x = lerp(from.x, to.x, eased);
    view.z = lerp(from.z, to.z, eased);
    view.yaw = lerp(from.yaw, to.yaw, eased);
    view.zoom = lerp(from.zoom, to.zoom, eased) + flight.lift * Math.sin(Math.PI * eased);
    if (t === 1) {
        Object.assign(view, to);
        rig.flight = null;
    }
    // So the player takes over from where the camera is now.
    Object.assign(goal, view);
}

/** The player moves the camera. This ends a flight. */
function steer(rig: CameraRig): void {
    rig.flight = null;
    rig.steered = true;
}

/** Wheel up zooms in. One notch of a mouse wheel is 1. */
export function zoomBy(rig: CameraRig, notches: number): void {
    steer(rig);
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
    steer(rig);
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
    if (input.right !== 0 || input.forward !== 0 || input.spin !== 0) steer(rig);
    if (rig.flight) {
        stepFlight(rig, rig.flight, dt);
        return;
    }

    const { view, goal } = rig;
    const { panSpeed } = lensAt(view.zoom);

    goal.yaw += clamp(input.spin, -1, 1) * SPIN_SPEED * dt;
    if (!dragging) {
        const length = Math.max(1, Math.hypot(input.right, input.forward));
        const reach = (panSpeed * dt) / length;
        const [dx, dz] = onGround(view.yaw, input.right * reach, input.forward * reach);
        goal.x += dx;
        goal.z += dz;
        // A shot of a far building may rest past the limit. The player's own moves may not.
        if (rig.steered) pushBack(goal, view.zoom, panSpeed, dt);
    }

    const k = 1 - Math.exp(-dt * EASE);
    view.zoom = lerp(view.zoom, goal.zoom, k);
    view.yaw = lerp(view.yaw, goal.yaw, k);
    stopAtBand(goal, view.zoom);
    view.x = lerp(view.x, goal.x, k);
    view.z = lerp(view.z, goal.z, k);
    stopAtBand(view, view.zoom);
}
