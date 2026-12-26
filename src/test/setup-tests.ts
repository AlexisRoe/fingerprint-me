import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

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

globalThis.ResizeObserver ??= ResizeObserverStub

// What `defineMinervaConfig` builds into the page, with fixed values, so tests of the build line always read the same.
Object.assign(globalThis, {
  __MINERVA_BUILD_INFO__: {
    version: '0.0.0-test',
    commit: '0000000',
    commitUrl: 'https://github.com/AlexisRoe/minerva-fingerprint-me/commit/0000000',
    builtAt: '2026-01-01 00:00 UTC',
  },
})

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
})
