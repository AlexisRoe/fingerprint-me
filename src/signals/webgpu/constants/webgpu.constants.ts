/** Adapter limits recorded; they differ between GPU families. */
export const WEBGPU_LIMITS = [
  "maxTextureDimension2D",
  "maxTextureArrayLayers",
  "maxBindGroups",
  "maxBufferSize",
  "maxStorageBufferBindingSize",
  "maxComputeWorkgroupStorageSize",
  "maxComputeInvocationsPerWorkgroup",
  "maxComputeWorkgroupSizeX",
  "maxColorAttachments",
  "maxVertexBuffers",
  "subgroupMinSize",
  "subgroupMaxSize",
] as const;
