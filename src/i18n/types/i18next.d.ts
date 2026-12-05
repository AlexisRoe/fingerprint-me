import "i18next";
import type { TranslationResource } from "@/i18n/types/translation.types";

declare module "i18next" {
  /** Makes `t()` keys type-checked against the English texts. */
  interface CustomTypeOptions {
    /** The namespace every key lives in. */
    defaultNS: "translation";
    /** The texts of the default namespace. */
    resources: { translation: TranslationResource };
    /** `t()` never returns `null`; missing keys fall back to English. */
    returnNull: false;
  }
}
