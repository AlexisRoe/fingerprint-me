/** The visitor's display preferences; kept on their device only. */
export interface Settings {
  /** Whether fingerprint cards show the raw collected value next to its hash. */
  showRawValues: boolean;
}

/** The name of one setting, e.g. `"showRawValues"`. */
export type SettingKey = keyof Settings;
