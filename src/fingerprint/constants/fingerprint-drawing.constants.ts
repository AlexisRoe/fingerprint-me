/** Size of the drawing's coordinate space (the SVG `viewBox`), as in the prototype. */
export const DRAWING_VIEWBOX = { width: 260, height: 300 } as const;

/** The fingertip outline every line is clipped to: centre and radii in drawing units. */
export const DRAWING_TIP = { cx: 130, cy: 150, rx: 118, ry: 140 } as const;

/** Number of ridge lines per drawing. */
export const DRAWING_RIDGES = 22;

/** Number of ridge lines drawn in the accent colour. */
export const DRAWING_ACCENT_RIDGES = 3;

/** Points per ridge line. */
export const DRAWING_POINTS_PER_RIDGE = 17;

/** Radius of the innermost ridge and growth per ridge, in drawing units. */
export const DRAWING_RADIUS = { inner: 10, step: 6.2 } as const;

/** Seed of the placeholder drawing shown while no ID exists yet. */
export const PLACEHOLDER_DRAWING_SEED = "fingerprint-inspector";
