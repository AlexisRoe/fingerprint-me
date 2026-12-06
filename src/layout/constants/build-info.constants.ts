import type { BuildInfo } from "@/shared/types/build-info.types";

/**
 * The running build, fixed by `vite build` (`define` in `vite.config.ts`, from
 * `scripts/build/build-info.ts`). Tests get fixed values from `vitest.config.ts`.
 */
export const BUILD_INFO: Readonly<BuildInfo> = __BUILD_INFO__;
