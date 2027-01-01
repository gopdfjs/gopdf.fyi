import "@testing-library/jest-dom";
import { vi } from "vitest";

// Fallback for Node runtimes (e.g. Node 25) where globalThis.localStorage may
// exist without a working Storage implementation.
if (typeof window !== "undefined" && typeof window.localStorage?.setItem !== "function") {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    value: memoryStorage,
    configurable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: memoryStorage,
    configurable: true,
  });
}

// Mock next-intl
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en-US",
  useMessages: () => ({}),
  useTimeZone: () => "UTC",
  useNow: () => new Date(),
}));

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
  usePathname: vi.fn(() => "/"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useParams: vi.fn(() => ({})),
  useSelectedLayoutSegment: vi.fn(() => null),
  useSelectedLayoutSegments: vi.fn(() => []),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
  notFound: vi.fn(),
}));

// Mock @gopdf/i18n navigation (depends on next-intl)
vi.mock("@gopdf/i18n", () => ({
  Link: vi.fn(({ children }) => children),
  redirect: vi.fn(),
  usePathname: vi.fn(() => "/"),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  })),
  getPathname: vi.fn(() => "/"),
  routing: { defaultLocale: "en-US", locales: ["en-US"] },
}));

// Mock next-intl/navigation
vi.mock("next-intl/navigation", () => {
  const mockNav = {
    Link: vi.fn(({ children }) => children),
    redirect: vi.fn(),
    usePathname: vi.fn(() => "/"),
    useRouter: vi.fn(() => ({
      push: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
    })),
    getPathname: vi.fn(() => "/"),
  };
  return {
    createNavigation: vi.fn(() => mockNav),
    createSharedPathnamesNavigation: vi.fn(() => mockNav),
    createLocalizedPathnamesNavigation: vi.fn(() => mockNav),
  };
});
