"use client";
import type { ReactNode } from "react";
import { Link } from "@gopdf/i18n";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { useHistoryStore } from "@/lib/store";
import { TOOL_SLUG_TO_MESSAGE_KEY } from "@/lib/toolSlugToMessageKey";
import {
  FileEdit,
  Combine,
  Scissors,
  Minimize2,
  RotateCw,
  Image as ImageIcon,
  FileImage,
  Type,
  Lock,
  Unlock,
  FileCheck,
  PenTool,
  Hash,
  FileText,
  Columns2,
  Crop,
  LayoutGrid,
  Layout,
  ClipboardList,
  Trash2,
  Clock,
  Search,
  GitCompare,
  Activity,
  ImagePlus,
  Code,
  FileCode,
  Presentation,
  FileSpreadsheet,
  Eraser,
  Wrench,
  Palette,
  Camera,
  BookOpen,
  AlignLeft,
  Maximize2,
  ArrowDownUp,
} from "lucide-react";

const HOME_TOOL_SLUGS: { slug: string; icon: ReactNode }[] = [
  { slug: "ocr", icon: <Search className="w-6 h-6" /> },
  { slug: "edit", icon: <FileEdit className="w-6 h-6" /> },
  { slug: "merge", icon: <Combine className="w-6 h-6" /> },
  { slug: "compare", icon: <GitCompare className="w-6 h-6" /> },
  { slug: "split", icon: <Scissors className="w-6 h-6" /> },
  { slug: "compress", icon: <Minimize2 className="w-6 h-6" /> },
  { slug: "repair", icon: <Wrench className="w-6 h-6" /> },
  { slug: "grayscale", icon: <Palette className="w-6 h-6" /> },
  { slug: "rotate", icon: <RotateCw className="w-6 h-6" /> },
  { slug: "pdf-to-jpg", icon: <ImageIcon className="w-6 h-6" /> },
  { slug: "jpg-to-pdf", icon: <FileImage className="w-6 h-6" /> },
  { slug: "watermark", icon: <Type className="w-6 h-6" /> },
  { slug: "protect", icon: <Lock className="w-6 h-6" /> },
  { slug: "redact", icon: <Eraser className="w-6 h-6" /> },
  { slug: "unlock", icon: <Unlock className="w-6 h-6" /> },
  { slug: "organize", icon: <FileCheck className="w-6 h-6" /> },
  { slug: "reverse", icon: <ArrowDownUp className="w-6 h-6" /> },
  { slug: "sign", icon: <PenTool className="w-6 h-6" /> },
  { slug: "page-numbers", icon: <Hash className="w-6 h-6" /> },
  { slug: "pdf-to-word", icon: <FileText className="w-6 h-6" /> },
  { slug: "pdf-to-excel", icon: <FileSpreadsheet className="w-6 h-6" /> },
  { slug: "pdf-to-ppt", icon: <Presentation className="w-6 h-6" /> },
  { slug: "pdf-to-text", icon: <AlignLeft className="w-6 h-6" /> },
  { slug: "pdf-to-epub", icon: <BookOpen className="w-6 h-6" /> },
  { slug: "native-text-edit", icon: <Type className="w-6 h-6" /> },
  { slug: "crop", icon: <Crop className="w-6 h-6" /> },
  { slug: "resize", icon: <Maximize2 className="w-6 h-6" /> },
  { slug: "scan-to-pdf", icon: <Camera className="w-6 h-6" /> },
  { slug: "halve", icon: <Columns2 className="w-6 h-6" /> },
  { slug: "n-up", icon: <LayoutGrid className="w-6 h-6" /> },
  { slug: "form-filler", icon: <ClipboardList className="w-6 h-6" /> },
  { slug: "header-footer", icon: <Layout className="w-6 h-6" /> },
  { slug: "extract-images", icon: <ImagePlus className="w-6 h-6" /> },
  { slug: "understand-pdf", icon: <Activity className="w-6 h-6" /> },
  { slug: "html-to-pdf", icon: <Code className="w-6 h-6" /> },
  { slug: "markdown-to-pdf", icon: <FileCode className="w-6 h-6" /> },
];

export default function Home() {
  const t = useTranslations("HomePage");
  const tCat = useTranslations("ToolsCatalog");
  const tHist = useTranslations("History");
  const { items, removeItem, clearHistory } = useHistoryStore();
  /** Avoid SSR/client mismatch for history block without setState in an effect. */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <section className="relative bg-white pt-20 pb-16 px-4 overflow-hidden border-b">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl blur-[120px] opacity-20 pointer-events-none">
          <div className="absolute top-10 left-10 w-72 h-72 bg-brand rounded-full" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-brand-dark rounded-full" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative">
          <h1 className="text-5xl md:text-6xl font-black text-gray-900 tracking-tight leading-tight">
            {t("heroTitlePrimary")} <br />
            <span className="text-brand">{t("heroTitleAccent")}</span>
          </h1>
          <p className="mt-6 text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            {t("heroSubtitleBefore")}
            <span className="font-semibold text-gray-900 ml-1">{t("heroPrivacy")}</span>
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <div className="px-4 py-1.5 bg-brand-light text-brand text-xs font-bold rounded-full uppercase tracking-wider">
              {t("noSignup")}
            </div>
            <div className="px-4 py-1.5 bg-gray-100 text-gray-500 text-xs font-bold rounded-full uppercase tracking-wider">
              {t("browserNative")}
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 py-12 w-full space-y-16">
        {mounted && items.length > 0 && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-brand" />
                {tHist("title")}
              </h2>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors uppercase tracking-widest flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {tHist("clearAll")}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {items.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="bg-white border rounded-2xl p-4 flex items-center justify-between group hover:shadow-lg hover:border-brand/30 transition-all duration-300"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] font-bold text-brand uppercase tracking-wider mb-0.5">
                      {item.tool}
                    </span>
                    <span className="text-sm font-bold text-gray-900 truncate">{item.name}</span>
                    <span className="text-[10px] text-gray-400 font-semibold mt-1">
                      {new Date(item.timestamp).toLocaleDateString()} · {(item.size / 1024).toFixed(0)} KB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-2 ml-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="flex items-center gap-2 mb-8">
            <span className="w-2 h-6 bg-brand rounded-full" />
            <h2 className="text-xl font-bold text-gray-900">{t("allPdfTools")}</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {HOME_TOOL_SLUGS.filter(({ slug }) => slug in TOOL_SLUG_TO_MESSAGE_KEY).map(({ slug, icon }) => {
              const key = TOOL_SLUG_TO_MESSAGE_KEY[slug];
              return (
                <Link
                  key={slug}
                  href={`/tools/${slug}`}
                  className="group flex flex-col bg-white rounded-2xl border border-gray-200 p-6 hover:border-brand hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-gray-600 group-hover:bg-brand group-hover:text-white transition-all duration-300 mb-4 shadow-sm border border-gray-100">
                    {icon}
                  </div>
                  <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-brand transition-colors">
                    {tCat(`${key}.title`)}
                  </h3>
                  <p className="text-gray-400 text-[11px] mt-2 leading-relaxed font-medium">
                    {tCat(`${key}.homeDesc`)}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
