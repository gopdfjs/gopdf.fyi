"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import { useRouter } from "next/navigation";

const toolGroups = [
  { label: "Convert", tools: [{ slug: "pdf-to-jpg", name: "PDF to JPG" }, { slug: "jpg-to-pdf", name: "JPG to PDF" }, { slug: "pdf-to-word", name: "PDF to Word" }] },
  { label: "Optimize", tools: [{ slug: "compress", name: "Compress" }, { slug: "merge", name: "Merge" }, { slug: "split", name: "Split" }, { slug: "organize", name: "Organize Pages" }] },
  { label: "Edit", tools: [{ slug: "edit", name: "Edit PDF" }, { slug: "rotate", name: "Rotate" }, { slug: "crop", name: "Crop" }, { slug: "watermark", name: "Watermark" }, { slug: "header-footer", name: "Header & Footer" }, { slug: "page-numbers", name: "Page Numbers" }] },
  { label: "Security", tools: [{ slug: "protect", name: "Protect" }, { slug: "unlock", name: "Unlock" }] },
  { label: "Sign", tools: [{ slug: "sign", name: "Sign PDF" }] },
];

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 bg-[#f97316] rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <span className="font-bold text-gray-900 text-sm">PDF Tools</span>
        </Link>

        {/* Tools dropdown */}
        <div ref={toolsRef} className="relative">
          <button onClick={() => setToolsOpen((o) => !o)}
            className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-[#f97316] transition-colors">
            All Tools
            <svg className={`w-4 h-4 transition-transform ${toolsOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {toolsOpen && (
            <div className="absolute top-full left-0 mt-2 w-[520px] bg-white border rounded-xl shadow-xl p-5 grid grid-cols-3 gap-5"
              onClick={() => setToolsOpen(false)}>
              {toolGroups.map((g) => (
                <div key={g.label}>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">{g.label}</p>
                  <ul className="space-y-1">
                    {g.tools.map((t) => (
                      <li key={t.slug}>
                        <Link href={`/tools/${t.slug}`}
                          className="text-sm text-gray-700 hover:text-[#f97316] block py-0.5 transition-colors">
                          {t.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <Link href="/pricing" className="text-sm font-medium text-gray-600 hover:text-[#f97316] transition-colors">
          Pricing
        </Link>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <div ref={userRef} className="relative">
              <button onClick={() => setUserOpen((o) => !o)}
                className="w-8 h-8 rounded-full bg-[#f97316] text-white text-sm font-bold flex items-center justify-center">
                {user.name[0].toUpperCase()}
              </button>
              {userOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white border rounded-xl shadow-lg p-2">
                  <p className="px-3 py-1.5 text-xs text-gray-400 truncate">{user.email}</p>
                  <hr className="my-1" />
                  <button onClick={() => { logout(); setUserOpen(false); router.push("/"); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-gray-600 hover:text-[#f97316] transition-colors">
                Login
              </Link>
              <Link href="/register"
                className="bg-[#f97316] hover:bg-[#ea580c] text-white text-sm font-semibold px-4 py-1.5 rounded-lg transition-colors">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
