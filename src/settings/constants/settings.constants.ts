import type { Settings } from "@/settings/types/settings.types";

/** Settings of a first visit, and the fallback when saved settings are missing or invalid. */
export const DEFAULT_SETTINGS: Readonly<Settings> = { language: null };

/** localStorage key the settings are saved under. */
export const SETTINGS_STORAGE_NAME = "fpm-settings";

/**
 * Version of the saved settings format. Bump it, and add a migration, whenever the shape of
 * `Settings` changes. Version 1 held `showRawValues`; version 2 replaced it with `language`.
 */
export const SETTINGS_SCHEMA_VERSION = 2;
