import type { ReactNode } from "react";

/**
 * Root layout is required by Next.js; html/body live in `[locale]/layout.tsx`
 * so `<html lang>` matches the active locale (see next-intl routing guide).
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
