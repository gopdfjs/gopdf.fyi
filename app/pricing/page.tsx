"use client";
import Link from "next/link";
import { useState } from "react";

const check = <svg className="w-5 h-5 text-green-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>;
const dash = <span className="text-gray-300 block text-center">—</span>;

const features = [
  { name: "All PDF tools", free: check, premium: check, teams: check },
  { name: "File size limit", free: <span className="text-xs text-gray-500 block text-center">25 MB</span>, premium: <span className="text-xs text-gray-500 block text-center">Unlimited</span>, teams: <span className="text-xs text-gray-500 block text-center">Unlimited</span> },
  { name: "Ads", free: check, premium: dash, teams: dash },
  { name: "Batch processing", free: dash, premium: check, teams: check },
  { name: "API access", free: dash, premium: check, teams: check },
  { name: "Priority support", free: dash, premium: check, teams: check },
  { name: "Team management", free: dash, premium: dash, teams: check },
  { name: "Admin dashboard", free: dash, premium: dash, teams: check },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const monthly = { premium: 6.99, teams: 4.99 };
  const annualDiscount = 0.8;
  const price = (base: number) => annual ? (base * annualDiscount).toFixed(2) : base.toFixed(2);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-[#f97316] text-white py-14 px-4 text-center">
        <h1 className="text-4xl font-bold">Simple, transparent pricing</h1>
        <p className="mt-3 text-white/80">Start free. Upgrade when you need more.</p>
        <div className="mt-6 inline-flex items-center bg-white/20 rounded-full p-1 gap-1">
          <button onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!annual ? "bg-white text-[#f97316]" : "text-white"}`}>
            Monthly
          </button>
          <button onClick={() => setAnnual(true)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${annual ? "bg-white text-[#f97316]" : "text-white"}`}>
            Annual <span className="text-xs opacity-90">−20%</span>
          </button>
        </div>
      </div>

      {/* Cards */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          {/* Free */}
          <div className="bg-white rounded-2xl border p-8 flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">Free</h2>
            <p className="text-gray-500 text-sm mt-1">For occasional use</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">$0</span>
              <span className="text-gray-400 text-sm">/forever</span>
            </div>
            <Link href="/register"
              className="block text-center border border-[#f97316] text-[#f97316] hover:bg-[#fff7ed] font-semibold py-2.5 rounded-xl transition-colors">
              Get started free
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> All PDF tools</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Up to 25 MB per file</li>
              <li className="flex gap-2 text-gray-400"><span>✗</span> Ads shown</li>
            </ul>
          </div>

          {/* Premium */}
          <div className="bg-white rounded-2xl border-2 border-[#f97316] p-8 flex flex-col relative shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-[#f97316] text-white text-xs font-bold px-3 py-1 rounded-full">Most Popular</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">Premium</h2>
            <p className="text-gray-500 text-sm mt-1">For power users</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">${price(monthly.premium)}</span>
              <span className="text-gray-400 text-sm">/mo</span>
              {annual && <p className="text-xs text-green-600 mt-1">Billed ${(monthly.premium * annualDiscount * 12).toFixed(2)}/year</p>}
            </div>
            <Link href="/register"
              className="block text-center bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold py-2.5 rounded-xl transition-colors">
              Start free trial
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> Everything in Free</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Unlimited file size</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> No ads</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Batch processing</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> API access</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Priority support</li>
            </ul>
          </div>

          {/* Teams */}
          <div className="bg-white rounded-2xl border p-8 flex flex-col">
            <h2 className="text-xl font-bold text-gray-900">Teams</h2>
            <p className="text-gray-500 text-sm mt-1">For organizations</p>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-gray-900">${price(monthly.teams)}</span>
              <span className="text-gray-400 text-sm">/user/mo</span>
              {annual && <p className="text-xs text-green-600 mt-1">Min. 5 users</p>}
            </div>
            <Link href="/register"
              className="block text-center border border-[#f97316] text-[#f97316] hover:bg-[#fff7ed] font-semibold py-2.5 rounded-xl transition-colors">
              Start free trial
            </Link>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              <li className="flex gap-2"><span className="text-green-500">✓</span> Everything in Premium</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Team management</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Admin dashboard</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> SSO / SAML</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Dedicated support</li>
            </ul>
          </div>
        </div>

        {/* Feature table */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Compare plans</h2>
          <div className="bg-white rounded-2xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Feature</th>
                  <th className="px-6 py-3 text-gray-700 font-semibold">Free</th>
                  <th className="px-6 py-3 text-[#f97316] font-semibold">Premium</th>
                  <th className="px-6 py-3 text-gray-700 font-semibold">Teams</th>
                </tr>
              </thead>
              <tbody>
                {features.map((f, i) => (
                  <tr key={i} className={`border-b last:border-0 ${i % 2 === 0 ? "" : "bg-gray-50/50"}`}>
                    <td className="px-6 py-3 text-gray-700">{f.name}</td>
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
