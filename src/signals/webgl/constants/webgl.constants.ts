/** WebGL parameters read by name (`gl[name]` gives the enum); limits differ between GPUs and drivers. */
export const WEBGL_PARAMETERS = [
  "VERSION",
  "SHADING_LANGUAGE_VERSION",
  "VENDOR",
  "RENDERER",
  "MAX_TEXTURE_SIZE",
  "MAX_CUBE_MAP_TEXTURE_SIZE",
  "MAX_RENDERBUFFER_SIZE",
  "MAX_VIEWPORT_DIMS",
  "MAX_VERTEX_ATTRIBS",
  "MAX_VERTEX_UNIFORM_VECTORS",
  "MAX_VARYING_VECTORS",
  "MAX_FRAGMENT_UNIFORM_VECTORS",
  "MAX_TEXTURE_IMAGE_UNITS",
  "MAX_VERTEX_TEXTURE_IMAGE_UNITS",
  "MAX_COMBINED_TEXTURE_IMAGE_UNITS",
  "ALIASED_LINE_WIDTH_RANGE",
  "ALIASED_POINT_SIZE_RANGE",
] as const;

/** Shader stages whose number precision is read, keyed by the name used in the reading. */
export const WEBGL_SHADER_STAGES = {
  vertex: "VERTEX_SHADER",
  fragment: "FRAGMENT_SHADER",
} as const;

/** Number types whose range and precision are read per shader stage; GPUs differ in what they offer. */
export const WEBGL_PRECISION_TYPES = [
  "LOW_FLOAT",
  "MEDIUM_FLOAT",
  "HIGH_FLOAT",
  "LOW_INT",
  "MEDIUM_INT",
  "HIGH_INT",
] as const;
