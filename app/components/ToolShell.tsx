import Link from "next/link";

interface Props {
  title: string;
  description: string;
  children: React.ReactNode;
}

export default function ToolShell({ title, description, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-[#f97316] text-white py-10 px-4 text-center">
        <Link href="/" className="text-white/70 text-sm hover:text-white mb-3 inline-block">
          ← All tools
        </Link>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-white/80 mt-2 text-sm">{description}</p>
      </div>
      <div className="max-w-3xl mx-auto px-4 py-10">
        {children}
      </div>
      <p className="text-center text-gray-400 text-xs pb-8">
        All processing happens locally in your browser. Files are never uploaded.
      </p>
    </div>
  );
}
