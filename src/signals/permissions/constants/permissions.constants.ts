/** Permissions queried; names a browser does not know are recorded as `unsupported`. */
export const PERMISSION_NAMES = [
  "geolocation",
  "notifications",
  "camera",
  "microphone",
  "clipboard-read",
  "clipboard-write",
  "persistent-storage",
  "midi",
  "background-sync",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "screen-wake-lock",
  "local-fonts",
  "window-management",
  "storage-access",
] as const;
