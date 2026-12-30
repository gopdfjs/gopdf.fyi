import { useTranslations } from "next-intl";
import { Shield, Lock, EyeOff, BarChart3, Cookie, Users, Database, Scale } from "lucide-react";

export default function PrivacyPage() {
  const t = useTranslations("PrivacyPage");

  return (
    <div className="bg-gray-50 min-h-screen pt-20 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-[2.5rem] p-8 md:p-16 shadow-xl shadow-brand/5 border border-brand/5">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 bg-brand-light rounded-3xl flex items-center justify-center text-brand">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">{t("title")}</h1>
              <p className="text-gray-400 font-bold text-sm uppercase tracking-widest mt-1">{t("lastUpdated")}</p>
            </div>
          </div>

          <p className="text-xl text-gray-600 leading-relaxed mb-12">
            {t("intro")}
          </p>

          <div className="space-y-12">
            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("browserNativeTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("browserNativeDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                  <EyeOff className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("noDataCollectionTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("noDataCollectionDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("analyticsTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("analyticsDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform">
                  <Cookie className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("cookiesTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("cookiesDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-pink-50 rounded-2xl flex items-center justify-center text-pink-600 group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("ageTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("ageDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-teal-50 rounded-2xl flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                  <Database className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("dataRightsTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("dataRightsDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-600 group-hover:scale-110 transition-transform">
                  <Scale className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("governingLawTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("governingLawDesc")}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
