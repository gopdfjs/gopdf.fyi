"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { analyzePdf, PdfAnalysisResult } from "@/lib/tools/understand";
import { 
  Activity, ShieldAlert, FileText, Component, Database,
  Lock, Unlock, Printer, FileEdit, Copy, MessageSquare,
  ChevronRight, Info, Search, LucideIcon
} from "lucide-react";

type TabType = "overview" | "metadata" | "content" | "security";

export default function UnderstandPdfPage() {
  const t = useTranslations("ToolPages.understand");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<PdfAnalysisResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const runAnalysis = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);
    try {
      const res = await analyzePdf(file);
      setResult(res);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        tool: "understand-pdf",
        name: file.name,
        size: file.size,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to analyze document.");
    } finally {
      setProcessing(false);
    }
  };

  const tabs: { id: TabType; label: string; icon: LucideIcon }[] = [
    { id: "overview", label: t("tabs.overview"), icon: Activity },
    { id: "metadata", label: t("tabs.metadata"), icon: Database },
    { id: "content", label: t("tabs.content"), icon: Component },
    { id: "security", label: t("tabs.security"), icon: Lock },
  ];

  return (
    <ToolShell title={t("title")} description={t("description")}>
      {!result ? (
        <div className="max-w-2xl mx-auto space-y-6">
          <DropZone onFiles={(files) => setFile(files[0])} accept=".pdf" />
          {file && (
            <button onClick={runAnalysis} disabled={processing}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("analyzing")}
                </>
              ) : (
                t("action")
              )}
            </button>
          )}
          {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center font-medium border border-red-100 flex items-center justify-center gap-2">
            <ShieldAlert className="w-5 h-5" /> {error}
          </div>}
        </div>
      ) : (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Header & Navigation */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
               <h2 className="text-3xl font-black font-heading text-gray-900 tracking-tight">
                 {t("reportTitle")}
               </h2>
               <p className="text-gray-500 text-sm font-medium flex items-center gap-1 mt-1">
                 {result.fileName} <ChevronRight className="w-4 h-4" /> {result.fileSizeStr}
               </p>
            </div>
            <button onClick={() => { setFile(null); setResult(null); setActiveTab("overview"); }} 
              className="px-6 py-2.5 rounded-xl border-2 border-brand/10 hover:border-brand/40 text-brand font-bold text-sm transition-all bg-white hover:bg-brand/5 shadow-sm">
              {t("analyzeAnother")}
            </button>
          </div>

          {/* Tab Selector */}
          <div className="flex p-1 bg-gray-100 rounded-2xl overflow-x-auto no-scrollbar whitespace-nowrap">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                  activeTab === tab.id
                    ? "bg-white text-brand shadow-sm scale-[1.02]"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? "text-brand" : "text-gray-400"}`} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[400px]">
            {activeTab === "overview" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300">
                    <SummaryCard icon={FileText} label={t("pages")} value={result.pages} />
                    <SummaryCard icon={Search} label={t("metrics.version")} value={result.version} />
                    <SummaryCard 
                        icon={Activity} 
                        label={t("metrics.linearized")} 
                        value={result.isLinearized ? t("metrics.yes") : t("metrics.no")} 
                        color={result.isLinearized ? "text-green-600" : "text-gray-400"}
                    />
                    
                    <div className="md:col-span-3 grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <MetricBox label={t("imageStreams")} value={result.imageCount} />
                        <MetricBox label={t("rawImageSize")} value={`${result.imageRawSizeMb} MB`} />
                        <MetricBox label={t("formXObjects")} value={result.formCount} />
                        <MetricBox label={t("fontDeclarations")} value={result.fontCount} />
                    </div>

                    <div className="md:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                            <Info className="w-5 h-5 text-brand" /> {t("basicInfo")}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <InfoItem label={t("fileName")} value={result.fileName} />
                            <InfoItem label={t("fileSize")} value={result.fileSizeStr} />
                            <InfoItem label={t("metrics.version")} value={`PDF v${result.version}`} />
                            <InfoItem label={t("metrics.linearized")} value={result.isLinearized ? "Yes" : "No"} />
                        </div>
                    </div>

                    <div className={`${result.isEncrypted ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'} rounded-3xl p-6 border flex flex-col justify-center text-center gap-2`}>
                        {result.isEncrypted ? (
                            <>
                                <Lock className="w-10 h-10 text-red-500 mx-auto" />
                                <h3 className="font-black text-red-700">{t("encryptedTitle")}</h3>
                                <p className="text-xs text-red-600/80 leading-relaxed px-4">{t("encryptedDesc")}</p>
                            </>
                        ) : (
                            <>
                                <Unlock className="w-10 h-10 text-green-500 mx-auto" />
                                <h3 className="font-black text-green-700">Fully Unlocked</h3>
                                <p className="text-xs text-green-600/80 leading-relaxed px-4">This document is not encrypted and can be processed freely.</p>
                            </>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "metadata" && (
                <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 animate-in fade-in duration-300">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <Database className="w-6 h-6 text-brand" /> {t("metadata")}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                        <MetadataItem label={t("metaTitle")} value={result.title} />
                        <MetadataItem label={t("metaAuthor")} value={result.author} />
                        <MetadataItem label={t("metaCreator")} value={result.creator} />
                        <MetadataItem label={t("metaProducer")} value={result.producer} />
                        <MetadataItem label={t("metaCreatedAt")} value={result.creationDate} />
                        <MetadataItem label="Modification Date" value={result.modDate} />
                    </div>
                </div>
            )}

            {activeTab === "content" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-300">
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                           <FileText className="w-5 h-5 text-brand" /> {t("contentBreakdown.pages")}
                        </h3>
                        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {result.pageDetails.map((p, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                                    <span className="font-bold text-gray-400 text-xs">P.{p.label}</span>
                                    <span className="text-sm font-semibold text-gray-700">{p.width} × {p.height} pt</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                           <Component className="w-5 h-5 text-brand" /> {t("contentBreakdown.fonts")}
                        </h3>
                        {result.fonts.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {result.fonts.map((f, idx) => (
                                    <span key={idx} className="px-3 py-1.5 bg-brand/5 border border-brand/10 rounded-full text-xs font-bold text-brand shadow-sm">
                                        {f}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-400 text-sm italic py-8 text-center">{t("contentBreakdown.noFonts")}</p>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "security" && (
                <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
                    <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                            <ShieldAlert className="w-6 h-6 text-brand" /> {t("permissions.title")}
                        </h3>
                        <div className="space-y-4">
                            <PermissionRow icon={Printer} label={t("permissions.printing")} allowed={result.permissions.printing === "allowed"} />
                            <PermissionRow icon={FileEdit} label={t("permissions.modifying")} allowed={result.permissions.modifying === "allowed"} />
                            <PermissionRow icon={Copy} label={t("permissions.copying")} allowed={result.permissions.copying === "allowed"} />
                            <PermissionRow icon={MessageSquare} label={t("permissions.annotating")} allowed={result.permissions.annotating === "allowed"} />
                        </div>
                    </div>
                </div>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
}

interface SummaryCardProps {
    icon: LucideIcon;
    label: string;
    value: string | number;
    color?: string;
}

function SummaryCard({ icon: Icon, label, value, color = "text-gray-900" }: SummaryCardProps) {
  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
        <div className="p-3 bg-brand/5 rounded-2xl text-brand">
            <Icon className="w-6 h-6" />
        </div>
        <div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">{label}</div>
            <div className={`text-2xl font-black ${color}`}>{value}</div>
        </div>
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="bg-gray-50 rounded-2xl p-4 text-center border border-gray-100">
            <div className="text-2xl font-black text-gray-900 leading-none">{value}</div>
            <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-2">{label}</div>
        </div>
    );
}

function InfoItem({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="space-y-1">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</div>
            <div className="text-sm font-bold text-gray-900 break-all">{value}</div>
        </div>
    );
}

function MetadataItem({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="flex flex-col gap-1.5 group">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest group-hover:text-brand transition-colors">{label}</div>
            <div className="p-4 bg-gray-50 rounded-2xl text-sm font-bold text-gray-800 border border-transparent group-hover:border-brand/10 group-hover:bg-white transition-all shadow-sm">
                {value}
            </div>
        </div>
    );
}

interface PermissionRowProps {
    icon: LucideIcon;
    label: string;
    allowed: boolean;
}

function PermissionRow({ icon: Icon, label, allowed }: PermissionRowProps) {
    return (
        <div className="flex items-center justify-between p-4 rounded-2xl transition-all border border-gray-50 hover:border-brand/10 hover:shadow-sm">
            <div className="flex items-center gap-4">
                <div className={`p-2.5 rounded-xl ${allowed ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    <Icon className="w-5 h-5" />
                </div>
                <span className="font-bold text-gray-700">{label}</span>
            </div>
            <span className={`text-xs font-black uppercase px-3 py-1 rounded-full ${
                allowed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
                {allowed ? "Allowed" : "Not Allowed"}
            </span>
        </div>
    );
}
