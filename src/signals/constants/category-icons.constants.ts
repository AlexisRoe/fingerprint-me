import {
  GlobeIcon,
  LinkIcon,
  PanelLeftIcon,
  SettingsIcon,
  UsbIcon,
  VideoIcon,
} from "minerva-ui-lib/icons";
import type { SignalCategory } from "@/signals/types/signal.types";

/**
 * The icon of each signal category, on the filter chips and the signal cards. They help to scan; the
 * category's name always says the same in words.
 */
export const CATEGORY_ICONS = {
  device: UsbIcon,
  graphics: VideoIcon,
  browser: PanelLeftIcon,
  place: GlobeIcon,
  settings: SettingsIcon,
  network: LinkIcon,
} as const satisfies Record<SignalCategory, typeof GlobeIcon>;
