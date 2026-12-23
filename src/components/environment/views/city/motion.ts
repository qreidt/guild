const less_motion = window.matchMedia("(prefers-reduced-motion: reduce)");

/** True while the user asks the system for less motion. Decorative movement stops then. */
export function prefersStill(): boolean {
    return less_motion.matches;
}
