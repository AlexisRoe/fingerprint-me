/** Width and height of the off-screen WebGL drawing, in pixels. */
export const WEBGL_RENDER_SIZE = 64;

/** Hex characters of the drawing's hash shown on the card. */
export const WEBGL_RENDER_SHOWN_HASH_LENGTH = 12;

/**
 * Vertex shader: passes each corner's position on and gives it a colour from its position, so the GPU
 * interpolates a gradient across the triangles.
 */
export const WEBGL_RENDER_VERTEX_SHADER = `
attribute vec2 position;
varying vec3 color;
void main() {
  color = vec3(position * 0.5 + 0.5, sin(position.x * 3.7) * 0.5 + 0.5);
  gl_Position = vec4(position, 0.0, 1.0);
}`;

/**
 * Fragment shader: mixes the gradient with trigonometric patterns, whose last bits differ between GPU
 * models and drivers.
 */
export const WEBGL_RENDER_FRAGMENT_SHADER = `
precision mediump float;
varying vec3 color;
void main() {
  float wave = sin(color.x * 41.0) * cos(color.y * 37.0) + tan(color.z * 1.3);
  gl_FragColor = vec4(fract(color * 7.13 + wave), 1.0);
}`;

/** Corners (x, y in clip space) of three overlapping triangles, including thin slivers at the edges. */
export const WEBGL_RENDER_TRIANGLES = [
  -0.9, -0.9, 0.85, -0.7, -0.2, 0.95, 0.9, 0.9, -0.85, 0.7, 0.3, -0.95, -1.0, 0.02, 1.0, -0.01, 0.0,
  0.05,
] as const;
