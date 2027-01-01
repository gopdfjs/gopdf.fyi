import { NotFoundView } from "@/lib/not-found/NotFoundView";

/** Locale-scoped 404 — inherits Header/Footer from `[locale]/layout`. */
export default function LocaleNotFound() {
  return <NotFoundView />;
}
