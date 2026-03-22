import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { routing } from "@gopdf/i18n";

/** Root not-found: link to default-locale home. */
export default async function GlobalNotFound() {
  const t = await getTranslations({
    locale: routing.defaultLocale,
    namespace: "NotFound",
  });
  const home = `/${routing.defaultLocale}`;
  return (
    <html lang={routing.defaultLocale}>
      <body className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50 p-6">
        <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
        <Link href={home} className="text-[#f97316] font-semibold hover:underline">
          {t("homeCta")}
        </Link>
      </body>
    </html>
  );
}
