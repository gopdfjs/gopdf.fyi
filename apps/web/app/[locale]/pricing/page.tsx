"use client";
import { Link } from "@gopdf/i18n";
import { useTranslations } from "next-intl";
import { useState } from "react";

const check = <svg className="w-5 h-5 text-green-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>;
const dash = <span className="text-gray-300 block text-center">—</span>;

export default function PricingPage() {
  const t = useTranslations("PricingPage");
  const [annual, setAnnual] = useState(true);
  const monthly = { premium: 6.99, teams: 4.99 };
  const annualDiscount = 0.8;
  const price = (base: number) => (annual ? (base * annualDiscount).toFixed(2) : base.toFixed(2));

  const features = [
    { nameKey: "featAllTools" as const, free: check, premium: check, teams: check },
    {
      nameKey: "featFileLimit" as const,
      free: <span className="text-xs text-gray-500 block text-center">{t("mb25")}</span>,
      premium: <span className="text-xs text-gray-500 block text-center">{t("unlimited")}</span>,
      teams: <span className="text-xs text-gray-500 block text-center">{t("unlimited")}</span>,
    },
    { nameKey: "featAds" as const, free: check, premium: dash, teams: dash },
    { nameKey: "featBatch" as const, free: dash, premium: check, teams: check },
    { nameKey: "featApi" as const, free: dash, premium: check, teams: check },
    { nameKey: "featPriority" as const, free: dash, premium: check, teams: check },
    { nameKey: "featTeamMgmt" as const, free: dash, premium: dash, teams: check },
    { nameKey: "featAdmin" as const, free: dash, premium: dash, teams: check },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-[#f97316] text-white py-14 px-4 text-center">
        <h1 className="text-4xl font-bold">{t("heroTitle")}</h1>
        <p className="mt-3 text-white/80">{t("heroSubtitle")}</p>
        <div className="mt-6 inline-flex items-center bg-white/20 rounded-full p-1 gap-1">
          <button type="button" onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!annual ? "bg-white text-[#f97316]" : "text-white"}`}>
            {t("monthly")}
          </button>
          <button type="button" onClick={() => setAnnual(true)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${annual ? "bg-white text-[#f97316]" : "text-white"}`}>
            {t("annual")} <span className="text-xs opacity-90">{t("annualDiscount")}</span>
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border p-8 flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">{t("planFree")}</h2>
            <p className="text-gray-500 text-sm mt-1">{t("planFreeDesc")}</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">$0</span>
              <span className="text-gray-400 text-sm">{t("perForever")}</span>
            </div>
            <Link href="/register"
              className="block text-center border border-[#f97316] text-[#f97316] hover:bg-[#fff7ed] font-semibold py-2.5 rounded-xl transition-colors">
              {t("ctaFree")}
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("freeList1")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("freeList2")}</li>
              <li className="flex gap-2 text-gray-400"><span>✗</span> {t("freeList3")}</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border-2 border-[#f97316] p-8 flex flex-col relative shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-[#f97316] text-white text-xs font-bold px-3 py-1 rounded-full">{t("mostPopular")}</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">{t("planPremium")}</h2>
            <p className="text-gray-500 text-sm mt-1">{t("planPremiumDesc")}</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">${price(monthly.premium)}</span>
              <span className="text-gray-400 text-sm">{t("perMo")}</span>
              {annual && (
                <p className="text-xs text-green-600 mt-1">
                  {t("billedYear", { amount: (monthly.premium * annualDiscount * 12).toFixed(2) })}
                </p>
              )}
            </div>
            <Link href="/register"
              className="block text-center bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold py-2.5 rounded-xl transition-colors">
              {t("ctaTrial")}
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList1")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList2")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList3")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList4")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList5")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("premiumList6")}</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border p-8 flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">{t("planTeams")}</h2>
            <p className="text-gray-500 text-sm mt-1">{t("planTeamsDesc")}</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">${price(monthly.teams)}</span>
              <span className="text-gray-400 text-sm">{t("perUserMo")}</span>
              {annual && <p className="text-xs text-green-600 mt-1">{t("minUsers")}</p>}
            </div>
            <Link href="/register"
              className="block text-center border border-[#f97316] text-[#f97316] hover:bg-[#fff7ed] font-semibold py-2.5 rounded-xl transition-colors">
              {t("ctaTrial")}
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("teamsList1")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("teamsList2")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("teamsList3")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("teamsList4")}</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> {t("teamsList5")}</li>
            </ul>
          </div>
        </div>

        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">{t("compareTitle")}</h2>
          <div className="bg-white rounded-2xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">{t("tableFeature")}</th>
                  <th className="px-6 py-3 text-gray-700 font-semibold">{t("planFree")}</th>
                  <th className="px-6 py-3 text-[#f97316] font-semibold">{t("planPremium")}</th>
                  <th className="px-6 py-3 text-gray-700 font-semibold">{t("planTeams")}</th>
                </tr>
              </thead>
              <tbody>
                {features.map((f, i) => (
                  <tr key={f.nameKey} className={`border-b last:border-0 ${i % 2 === 0 ? "" : "bg-gray-50/50"}`}>
                    <td className="px-6 py-3 text-gray-700">{t(f.nameKey)}</td>
                    <td className="px-6 py-3">{f.free}</td>
                    <td className="px-6 py-3">{f.premium}</td>
                    <td className="px-6 py-3">{f.teams}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
