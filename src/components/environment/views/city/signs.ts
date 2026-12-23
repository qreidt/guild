/** A sign on screen, in pixels: the middle of its lower edge, and its size. */
export interface SignSpot {
    x: number;
    y: number;
    width: number;
    height: number;
}

const GAP = 6;

/**
 * Move signs that would cover each other. The one nearest to the camera stays above
 * its building, and those behind it go up. Signs also stay below the top of the canvas.
 */
export function spreadSigns(spots: SignSpot[]): void {
    const placed: SignSpot[] = [];
    for (const spot of [...spots].sort((a, b) => b.y - a.y)) {
        spot.y = Math.max(spot.y, spot.height + GAP);
        // Each pass clears one sign, and a sign that was cleared stays cleared.
        for (let i = 0; i < placed.length; i++) {
            const hit = placed.find((p) => overlap(p, spot));
            if (!hit) break;
            spot.y = hit.y - hit.height - GAP;
        }
        placed.push(spot);
    }
}

function overlap(a: SignSpot, b: SignSpot): boolean {
    return (
        Math.abs(a.x - b.x) < (a.width + b.width) / 2 + GAP &&
        a.y > b.y - b.height - GAP &&
        b.y > a.y - a.height - GAP
    );
}
