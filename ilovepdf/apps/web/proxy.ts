import createMiddleware from "next-intl/middleware";
import { routing } from "@gopdf/i18n";

/** Locale negotiation + prefix handling (Next.js 16 uses proxy.ts instead of middleware.ts). */
export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
