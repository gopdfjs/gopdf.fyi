import Link from "next/link";

const tools = [
  { slug: "edit", title: "Edit PDF", desc: "Add text to any page", icon: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" },
  { slug: "merge", title: "Merge PDF", desc: "Combine PDFs into one", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
  { slug: "split", title: "Split PDF", desc: "Separate pages into files", icon: "M9 2H5a2 2 0 00-2 2v16a2 2 0 002 2h14a2 2 0 002-2V9l-7-7zm-2 0v6h6M12 12v6m-3-3h6" },
  { slug: "compress", title: "Compress PDF", desc: "Reduce file size", icon: "M19 9l-7 7-7-7" },
  { slug: "rotate", title: "Rotate PDF", desc: "Rotate pages any angle", icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" },
  { slug: "pdf-to-jpg", title: "PDF to JPG", desc: "Convert pages to images", icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" },
  { slug: "jpg-to-pdf", title: "JPG to PDF", desc: "Turn images into a PDF", icon: "M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { slug: "watermark", title: "Watermark PDF", desc: "Stamp text on every page", icon: "M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" },
  { slug: "protect", title: "Protect PDF", desc: "Add password security", icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" },
  { slug: "unlock", title: "Unlock PDF", desc: "Remove password protection", icon: "M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" },
  { slug: "organize", title: "Organize Pages", desc: "Reorder or delete pages", icon: "M4 6h16M4 10h16M4 14h16M4 18h16" },
  { slug: "sign", title: "Sign PDF", desc: "Draw or type your signature", icon: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" },
  { slug: "page-numbers", title: "Page Numbers", desc: "Add page numbers to PDF", icon: "M7 20l4-16m2 16l4-16M6 9h14M4 15h14" },
  { slug: "pdf-to-word", title: "PDF to Word", desc: "Extract text as .docx", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { slug: "crop", title: "Crop PDF", desc: "Trim page margins", icon: "M6 2v4m0 0H2m4 0l-4 4M18 2v4m0 0h4m-4 0l4 4M6 22v-4m0 0H2m4 0l-4-4M18 22v-4m0 0h4m-4 0l4-4" },
  { slug: "header-footer", title: "Header & Footer", desc: "Add text to every page", icon: "M4 5h16M4 19h16M4 12h16" },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-[#f97316] text-white py-16 px-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight">PDF Tools</h1>
        <p className="mt-3 text-white/80 text-lg">All PDF tools you need — free &amp; runs entirely in your browser</p>
        <p className="mt-1 text-white/60 text-sm">No uploads. No servers. 100% private.</p>
      </div>

      {/* Tools grid */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {tools.map((t) => (
            <Link key={t.slug} href={`/tools/${t.slug}`}
              className="group flex flex-col items-center text-center bg-white rounded-xl border border-gray-200 p-5 hover:border-[#f97316] hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-[#fff7ed] rounded-xl flex items-center justify-center mb-3 group-hover:bg-[#f97316] transition-colors">
                <svg className="w-6 h-6 text-[#f97316] group-hover:text-white transition-colors" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d={t.icon} />
                </svg>
              </div>
              <span className="font-semibold text-gray-800 text-sm leading-tight">{t.title}</span>
              <span className="text-gray-400 text-xs mt-1 leading-tight">{t.desc}</span>
            </Link>
          ))}
        </div>
      </div>

      <footer className="text-center text-gray-400 text-xs pb-10">
        Built with Next.js · All processing in-browser via pdf-lib &amp; PDF.js
      </footer>
    </div>
  );
}
