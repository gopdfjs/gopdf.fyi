"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useHistoryStore } from "@/lib/store";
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
    Crop,
    Layout,
    Trash2,
    Clock,
    Search,
} from "lucide-react";

const tools = [
    {
        slug: "ocr",
        title: "OCR PDF",
        desc: "Make scanned PDFs searchable",
        icon: <Search className="w-6 h-6" />,
    },
    {
        slug: "edit",
        title: "Edit PDF",
        desc: "Add text to any page",
        icon: <FileEdit className="w-6 h-6" />,
    },
    {
        slug: "merge",
        title: "Merge PDF",
        desc: "Combine PDFs into one",
        icon: <Combine className="w-6 h-6" />,
    },
    {
        slug: "split",
        title: "Split PDF",
        desc: "Separate pages into files",
        icon: <Scissors className="w-6 h-6" />,
    },
    {
        slug: "compress",
        title: "Compress PDF",
        desc: "Reduce file size",
        icon: <Minimize2 className="w-6 h-6" />,
    },
    {
        slug: "rotate",
        title: "Rotate PDF",
        desc: "Rotate pages any angle",
        icon: <RotateCw className="w-6 h-6" />,
    },
    {
        slug: "pdf-to-jpg",
        title: "PDF to JPG",
        desc: "Convert pages to images",
        icon: <ImageIcon className="w-6 h-6" />,
    },
    {
        slug: "jpg-to-pdf",
        title: "JPG to PDF",
        desc: "Turn images into a PDF",
        icon: <FileImage className="w-6 h-6" />,
    },
    {
        slug: "watermark",
        title: "Watermark PDF",
        desc: "Stamp text on every page",
        icon: <Type className="w-6 h-6" />,
    },
    {
        slug: "protect",
        title: "Protect PDF",
        desc: "Add password security",
        icon: <Lock className="w-6 h-6" />,
    },
    {
        slug: "unlock",
        title: "Unlock PDF",
        desc: "Remove password protection",
        icon: <Unlock className="w-6 h-6" />,
    },
    {
        slug: "organize",
        title: "Organize Pages",
        desc: "Reorder or delete pages",
        icon: <FileCheck className="w-6 h-6" />,
    },
    {
        slug: "sign",
        title: "Sign PDF",
        desc: "Draw or type your signature",
        icon: <PenTool className="w-6 h-6" />,
    },
    {
        slug: "page-numbers",
        title: "Page Numbers",
        desc: "Add page numbers to PDF",
        icon: <Hash className="w-6 h-6" />,
    },
    {
        slug: "pdf-to-word",
        title: "PDF to Word",
        desc: "Extract text as .docx",
        icon: <FileText className="w-6 h-6" />,
    },
    {
        slug: "crop",
        title: "Crop PDF",
        desc: "Trim page margins",
        icon: <Crop className="w-6 h-6" />,
    },
    {
        slug: "header-footer",
        title: "Header & Footer",
        desc: "Add text to every page",
        icon: <Layout className="w-6 h-6" />,
    },
];

export default function Home() {
    const { items, removeItem, clearHistory } = useHistoryStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Hero Section */}
            <section className="relative bg-white pt-20 pb-16 px-4 overflow-hidden border-b">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl blur-[120px] opacity-20 pointer-events-none">
                    <div className="absolute top-10 left-10 w-72 h-72 bg-brand rounded-full" />
                    <div className="absolute bottom-10 right-10 w-96 h-96 bg-brand-dark rounded-full" />
                </div>

                <div className="max-w-4xl mx-auto text-center relative">
                    <h1 className="text-5xl md:text-6xl font-black text-gray-900 tracking-tight leading-tight">
                        Born for Convenience. <br />{" "}
                        <span className="text-brand">
                            Perfected for You.
                        </span>
                    </h1>
                    <p className="mt-6 text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                        Fast, free, and runs entirely in your browser. No
                        uploads, no servers,
                        <span className="font-semibold text-gray-900 ml-1">
                            100% private.
                        </span>
                    </p>
                    <div className="mt-10 flex flex-wrap justify-center gap-3">
                        <div className="px-4 py-1.5 bg-brand-light text-brand text-xs font-bold rounded-full uppercase tracking-wider">
                            No Signup Required
                        </div>
                        <div className="px-4 py-1.5 bg-gray-100 text-gray-500 text-xs font-bold rounded-full uppercase tracking-wider">
                            Browser Native
                        </div>
                        <div className="px-4 py-1.5 bg-gray-100 text-gray-500 text-xs font-bold rounded-full uppercase tracking-wider">
                            Open Source
                        </div>
                    </div>
                </div>
            </section>

            <main className="flex-1 max-w-7xl mx-auto px-4 py-12 w-full space-y-16">
                {/* Recent Activity */}
                {mounted && items.length > 0 && (
                    <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                <Clock className="w-5 h-5 text-brand" />
                                Recent Activity
                            </h2>
                            <button
                                onClick={clearHistory}
                                className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors uppercase tracking-widest flex items-center gap-1.5"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Clear All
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
                                        <span className="text-sm font-bold text-gray-900 truncate">
                                            {item.name}
                                        </span>
                                        <span className="text-[10px] text-gray-400 font-semibold mt-1">
                                            {new Date(
                                                item.timestamp,
                                            ).toLocaleDateString()}{" "}
                                            · {(item.size / 1024).toFixed(0)} KB
                                        </span>
                                    </div>
                                    <button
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

                {/* Tools Grid Area */}
                <section>
                    <div className="flex items-center gap-2 mb-8">
                        <span className="w-2 h-6 bg-brand rounded-full" />
                        <h2 className="text-xl font-bold text-gray-900">
                            All PDF Tools
                        </h2>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        {tools.map((t) => (
                            <Link
                                key={t.slug}
                                href={`/tools/${t.slug}`}
                                className="group flex flex-col bg-white rounded-2xl border border-gray-200 p-6 hover:border-brand hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                            >
                                <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-gray-600 group-hover:bg-brand group-hover:text-white transition-all duration-300 mb-4 shadow-sm border border-gray-100">
                                    {t.icon}
                                </div>
                                <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-brand transition-colors">
                                    {t.title}
                                </h3>
                                <p className="text-gray-400 text-[11px] mt-2 leading-relaxed font-medium">
                                    {t.desc}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t bg-white py-12 px-4 mt-20">
                <div className="max-w-7xl mx-auto flex flex-col items-center gap-4">
                    <p className="text-gray-500 text-sm font-medium tracking-tight">
                        Built for{" "}
                        <span className="text-brand font-bold">gopdf.fyi</span>{" "}
                        — Professional, Private, &amp; Free.
                    </p>
                    <div className="flex gap-6 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                        <Link
                            href="#"
                            className="hover:text-brand transition-colors"
                        >
                            Privacy
                        </Link>
                        <Link
                            href="#"
                            className="hover:text-brand transition-colors"
                        >
                            Terms
                        </Link>
                        <Link
                            href="#"
                            className="hover:text-brand transition-colors"
                        >
                            Open Source
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
