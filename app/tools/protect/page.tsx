"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { protectPdf } from "@/lib/tools/protect";

export default function ProtectPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file || !password || password !== confirm) return;
    setProcessing(true);
    try { setResult(await protectPdf(file, password)); }
    finally { setProcessing(false); }
  };

  const mismatch = confirm.length > 0 && password !== confirm;

  return (
    <ToolShell title="Protect PDF" description="Add password protection to your PDF file">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm password"
            className={`w-full border rounded-lg px-4 py-2 text-sm focus:outline-none ${mismatch ? "border-red-400" : "focus:border-[#f97316]"}`} />
          {mismatch && <p className="text-red-500 text-xs">Passwords do not match</p>}
          <button onClick={run} disabled={processing || !password || mismatch}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Protecting…" : "Protect PDF"}
          </button>
          {result && <DownloadButton data={result} filename="protected.pdf" label="Download protected PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
