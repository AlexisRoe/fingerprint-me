import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { useSettings } from "@/settings/hooks/use-settings.hook";
import { createSettingsStore } from "@/settings/store/settings.store";
import { SettingsStoreContext } from "@/settings/store/settings-store.context";

describe("useSettings", () => {
  it("returns the settings and changes them", () => {
    const store = createSettingsStore();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SettingsStoreContext value={store}>{children}</SettingsStoreContext>
    );
    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => result.current.setSetting("showRawValues", true));

    expect(result.current.settings).toEqual({ showRawValues: true });
  });

  it("fails loudly when the app forgot to provide the settings store", () => {
    expect(() => renderHook(() => useSettings())).toThrow("SettingsStoreContext is missing.");
  });
});
