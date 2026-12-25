import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

/**
 * Stands in for the browser's `ResizeObserver`, which jsdom does not have. jsdom has no layout either,
 * so no size ever changes and it never reports one.
 */
class ResizeObserverStub implements ResizeObserver {
  /** Does nothing. */
  observe(): void {}
  /** Does nothing. */
  unobserve(): void {}
  /** Does nothing. */
  disconnect(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverStub;

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});
