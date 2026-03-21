"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { unlockPdf } from "@/lib/tools/unlock";

export default function UnlockPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    try {
      setResult(await unlockPdf(file, password));
    } catch {
      setError("Wrong password or file is not encrypted.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title="Unlock PDF" description="Remove password protection from a PDF file">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); setError(""); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); setError(""); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter PDF password"
            className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          {error && <p className="text-red-500 text-xs">{error}</p>}
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Unlocking…" : "Remove password"}
          </button>
          {result && <DownloadButton data={result} filename="unlocked.pdf" label="Download unlocked PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
