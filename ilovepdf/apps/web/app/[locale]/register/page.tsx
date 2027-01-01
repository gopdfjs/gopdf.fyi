"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@gopdf/i18n";
import { useAuth } from "@/app/components/AuthProvider";

export default function RegisterPage() {
  const t = useTranslations("AuthRegister");
  const { login } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const strength = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password)].filter(Boolean).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError(t("errorRequired"));
      return;
    }
    if (password !== confirm) {
      setError(t("errorPasswordMatch"));
      return;
    }
    login(email, password, name);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-[#f97316] rounded-xl flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
          <p className="text-gray-500 text-sm mt-1">{t("subtitle")}</p>
        </div>

        <button type="button" className="w-full flex items-center justify-center gap-2 border rounded-lg py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors mb-4">
          <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          {t("google")}
        </button>

        <div className="flex items-center gap-3 mb-4">
          <hr className="flex-1 border-gray-200" />
          <span className="text-xs text-gray-400">{t("or")}</span>
          <hr className="flex-1 border-gray-200" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {error && <p className="text-red-500 text-xs text-center">{error}</p>}
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")}
            className="w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#f97316]" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("emailPlaceholder")}
            className="w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#f97316]" />
          <div>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("passwordPlaceholder")}
              className="w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#f97316]" />
            {password && (
              <div className="flex gap-1 mt-1.5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full ${i < strength ? (strength === 1 ? "bg-red-400" : strength === 2 ? "bg-yellow-400" : "bg-green-400") : "bg-gray-200"}`} />
                ))}
              </div>
            )}
          </div>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={t("confirmPlaceholder")}
            className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none ${confirm && confirm !== password ? "border-red-400" : "focus:border-[#f97316]"}`} />
          <button type="submit"
            className="w-full bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold py-2.5 rounded-lg transition-colors">
            {t("submit")}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-5">
          {t("hasAccount")}{" "}
          <Link href="/login" className="text-[#f97316] font-semibold hover:underline">{t("signIn")}</Link>
        </p>
      </div>
    </div>
  );
}
