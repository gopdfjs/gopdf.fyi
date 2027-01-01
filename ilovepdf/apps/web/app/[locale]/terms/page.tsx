import { useTranslations } from "next-intl";
import { FileText, CheckCircle2, AlertTriangle, Scale, RefreshCw, UserCheck, Copyright, XCircle, Gavel } from "lucide-react";

export default function TermsPage() {
  const t = useTranslations("TermsPage");

  return (
    <div className="bg-gray-50 min-h-screen pt-20 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-[2.5rem] p-8 md:p-16 shadow-xl shadow-brand/5 border border-brand/5">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 bg-brand-light rounded-3xl flex items-center justify-center text-brand">
              <FileText className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">{t("title")}</h1>
              <p className="text-gray-400 font-bold text-sm uppercase tracking-widest mt-1">{t("lastUpdated")}</p>
            </div>
          </div>

          <p className="text-xl text-gray-600 leading-relaxed mb-12 flex items-center gap-3 bg-brand/5 p-6 rounded-2xl border border-brand/10">
            <CheckCircle2 className="w-6 h-6 text-brand shrink-0" />
            {t("acceptance")}
          </p>

          <div className="space-y-12">
            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-yellow-50 rounded-2xl flex items-center justify-center text-yellow-600 group-hover:scale-110 transition-transform">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("noWarrantyTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("noWarrantyDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-50 rounded-2xl flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
                  <Scale className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("limitationLiabilityTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("limitationLiabilityDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform">
                  <UserCheck className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("usageTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("usageDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-violet-50 rounded-2xl flex items-center justify-center text-violet-600 group-hover:scale-110 transition-transform">
                  <Copyright className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("intellectualPropertyTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("intellectualPropertyDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 group-hover:scale-110 transition-transform">
                  <XCircle className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("terminationTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("terminationDesc")}
              </p>
            </section>

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform">
                  <Gavel className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("disputeTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("disputeDesc")}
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

            <section className="group">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">{t("changesTitle")}</h2>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg">
                {t("changesDesc")}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
