"use client";
import { Link } from "@gopdf/i18n";
import { useTranslations } from "next-intl";

export default function Footer() {
  const t = useTranslations("HomePage");

  return (
    <footer className="border-t bg-white py-12 px-4 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col items-center gap-4">
        <p className="text-gray-500 text-sm font-medium tracking-tight text-center">
          {t("footerTagline", { brand: t("footerBrand") })}
        </p>
        <div className="flex gap-6 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
          <Link href="/privacy" className="hover:text-brand transition-colors">
            {t("footerPrivacy")}
          </Link>
          <Link href="/terms" className="hover:text-brand transition-colors">
            {t("footerTerms")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
