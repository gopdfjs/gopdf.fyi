"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DownloadButton from "@/app/components/DownloadButton";
import CropEditor from "@/app/components/CropEditor";
import {
  buildScannedPdf,
  detectDocumentQuad,
  processScanPage,
  type CropQuad,
  type ScanFilter,
  type ScanPage,
} from "@/lib/tools/scanToPdf";

type Shot = ScanPage & { url: string; candidate: CropQuad | null };
type Problem = "insecure" | "unsupported" | "denied" | "noDevice" | "cameraFailed" | "captureFailed" | "exportFailed";

const FILTERS: { value: ScanFilter; label: string }[] = [
  { value: "photo", label: "photo" },
  { value: "grayscale", label: "grayscale" },
  { value: "black-and-white", label: "blackAndWhite" },
];
const ANALYSIS_MAX = 640;
const PREVIEW_MAX = 1200;

const primary = "bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-xl transition-colors";
const secondary = "border border-gray-200 hover:border-gray-300 disabled:opacity-40 rounded-lg px-3 py-2 text-sm font-medium";

function toCanvas(video: HTMLVideoElement, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(video, 0, 0, width, height);
  return { canvas, context };
}

function findCandidate(video: HTMLVideoElement, width: number, height: number): CropQuad | null {
  const scale = Math.min(1, ANALYSIS_MAX / Math.max(width, height));
  const w = Math.round(width * scale), h = Math.round(height * scale);
  const found = detectDocumentQuad(toCanvas(video, w, h).context.getImageData(0, 0, w, h));
  if (!found) return null;
  return {
    corners: found.corners.map(({ x, y }) => ({
      x: Math.min(width - 1, Math.round(x / scale)),
      y: Math.min(height - 1, Math.round(y / scale)),
    })) as CropQuad["corners"],
  };
}

const stopTracks = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());

export default function ScanToPdfPage() {
  const t = useTranslations("ToolPages.scanToPdf");
  const { title, pageDesc } = useToolCatalog("scan-to-pdf");
  const [shots, setShots] = useState<Shot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  const [cameras, setCameras] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /** Bumped on every start/stop so a late getUserMedia result is discarded. */
  const requestRef = useRef(0);
  const retakeRef = useRef<string | null>(null);
  const capturingRef = useRef(false);
  const shotsRef = useRef<Shot[]>([]);

  const selected = shots.find((shot) => shot.id === selectedId) ?? null;
  const busy = progress !== null;

  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);

  useEffect(
    () => () => {
      requestRef.current++;
      stopTracks(streamRef.current);
      shotsRef.current.forEach((shot) => URL.revokeObjectURL(shot.url));
    },
    [],
  );

  useEffect(() => {
    if (stream && videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const image = selected?.image, crop = selected?.crop, filter = selected?.filter, id = selected?.id;
  useEffect(() => {
    if (!image || !filter || !id) return;
    let stale = false;
    let url: string | null = null;
    const timer = setTimeout(async () => {
      try {
        const blob = await processScanPage(
          { id, image, crop: crop ?? null, filter, width: 0, height: 0 },
          { maxDimension: PREVIEW_MAX },
        );
        if (stale) return;
        url = URL.createObjectURL(blob);
        setPreview({ id, url });
      } catch {
        if (!stale) setPreview(null);
      }
    }, 150);
    return () => {
      stale = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [image, crop, filter, id]);

  const releaseCamera = () => {
    requestRef.current++;
    stopTracks(streamRef.current);
    streamRef.current = null;
    setStream(null);
    setStarting(false);
  };

  const startCamera = async (deviceId?: string) => {
    releaseCamera();
    setProblem(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem(window.isSecureContext === false ? "insecure" : "unsupported");
      return;
    }
    const request = requestRef.current;
    setStarting(true);
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } }),
          width: { ideal: 2560 },
          height: { ideal: 1920 },
        },
      });
      if (request !== requestRef.current) return stopTracks(next);
      streamRef.current = next;
      setStream(next);
      const devices = (await navigator.mediaDevices.enumerateDevices?.()) ?? [];
      setCameras(devices.filter((d) => d.kind === "videoinput").map((d) => d.deviceId));
    } catch (error) {
      if (request !== requestRef.current) return;
      const name = (error as DOMException).name;
      setProblem(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "noDevice"
            : "cameraFailed",
      );
    } finally {
      if (request === requestRef.current) setStarting(false);
    }
  };

  const switchCamera = () => {
    const current = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId;
    startCamera(cameras[(cameras.indexOf(current ?? "") + 1) % cameras.length]);
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || capturingRef.current) return;
    capturingRef.current = true;
    const request = requestRef.current;
    try {
      const width = video.videoWidth, height = video.videoHeight;
      if (!width || !height) throw new Error("No frame");
      const { canvas } = toCanvas(video, width, height);
      const candidate = findCandidate(video, width, height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
      if (!blob) throw new Error("Encoding failed");
      if (request !== requestRef.current) return;
      const replaced = shots.find((shot) => shot.id === retakeRef.current);
      if (replaced) URL.revokeObjectURL(replaced.url);
      const shot: Shot = {
        id: crypto.randomUUID(),
        image: blob,
        url: URL.createObjectURL(blob),
        width,
        height,
        crop: null,
        candidate,
        filter: replaced?.filter ?? "photo",
      };
      setShots((list) => (replaced ? list.map((s) => (s.id === replaced.id ? shot : s)) : [...list, shot]));
      setSelectedId(shot.id);
      setResult(null);
      setProblem(null);
      releaseCamera();
    } catch {
      setProblem("captureFailed");
    } finally {
      capturingRef.current = false;
    }
  };

  const openCamera = (retakeId: string | null) => {
    retakeRef.current = retakeId;
    startCamera();
  };

  const update = (change: Partial<Shot>) => {
    setShots((list) => list.map((s) => (s.id === selectedId ? { ...s, ...change } : s)));
    setResult(null);
  };

  const remove = () => {
    if (!selected) return;
    const index = shots.indexOf(selected);
    const next = shots.filter((s) => s !== selected);
    URL.revokeObjectURL(selected.url);
    setShots(next);
    setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? null);
    setResult(null);
  };

  const reorder = (offset: -1 | 1) => {
    if (!selected) return;
    const from = shots.indexOf(selected);
    const next = [...shots];
    [next[from], next[from + offset]] = [next[from + offset], next[from]];
    setShots(next);
    setResult(null);
  };

  const createPdf = async () => {
    setProblem(null);
    setResult(null);
    setProgress({ current: 0, total: shots.length });
    try {
      setResult(await buildScannedPdf(shots, {}, (current, total) => setProgress({ current, total })));
    } catch {
      setProblem("exportFailed");
    } finally {
      setProgress(null);
    }
  };

  const live = stream !== null;

  return (
    <ToolShell title={title} description={pageDesc} reportErrorMessage={problem ? t(problem) : undefined}>
      {problem && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {t(problem)}
        </p>
      )}

      {!live && !shots.length && (
        <div className="text-center space-y-4">
          <p className="text-sm text-gray-500">{t("intro")}</p>
          <button type="button" className={primary} disabled={starting} onClick={() => openCamera(null)}>
            {starting ? t("starting") : t("startCamera")}
          </button>
        </div>
      )}

      {live && (
        <div className="space-y-4">
          <video ref={videoRef} autoPlay playsInline muted aria-label={t("viewfinder")} className="w-full rounded-xl bg-black" />
          <div className="flex flex-wrap gap-3 justify-center">
            <button type="button" className={primary} onClick={capture}>{t("capture")}</button>
            {cameras.length > 1 && (
              <button type="button" className={secondary} onClick={switchCamera}>{t("switchCamera")}</button>
            )}
            <button type="button" className={secondary} onClick={releaseCamera}>{t("stopCamera")}</button>
          </div>
        </div>
      )}

      {!live && selected && (
        <fieldset disabled={busy} className="space-y-5 min-w-0">
          <ol className="flex gap-3 overflow-x-auto pb-1">
            {shots.map((shot, i) => (
              <li key={shot.id}>
                <button
                  type="button"
                  aria-label={t("pageLabel", { page: i + 1 })}
                  aria-current={shot.id === selected.id}
                  onClick={() => setSelectedId(shot.id)}
                  className={`block border-2 rounded-lg overflow-hidden ${shot.id === selected.id ? "border-[#f97316]" : "border-gray-200"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
                  <img src={shot.url} alt="" className="h-20 w-16 object-cover" />
                </button>
              </li>
            ))}
          </ol>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-gray-600">{t("cropLabel")}</p>
              <CropEditor
                key={selected.id}
                url={selected.url}
                width={selected.width}
                height={selected.height}
                crop={selected.crop}
                candidate={selected.candidate}
                onChange={(next) => update({ crop: next })}
              />
              <div className="flex flex-wrap gap-2">
                {selected.candidate && !selected.crop && (
                  <button type="button" className={secondary} onClick={() => update({ crop: selected.candidate })}>
                    {t("useDetected")}
                  </button>
                )}
                <button type="button" className={secondary} disabled={!selected.crop} onClick={() => update({ crop: null, candidate: null })}>
                  {t("resetCrop")}
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-600">{t("previewLabel")}</p>
              <div className="px-3 py-3">
                {preview?.id === selected.id && (
                  // eslint-disable-next-line @next/next/no-img-element -- local object URL
                  <img src={preview.url} alt={t("previewAlt")} className="mx-auto max-h-[60vh] max-w-full border" />
                )}
              </div>
            </div>
          </div>

          <div role="group" aria-label={t("filterLabel")} className="flex gap-2">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={selected.filter === value}
                onClick={() => update({ filter: value })}
                className={`${secondary} flex-1 ${selected.filter === value ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : ""}`}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={shots[0] === selected} onClick={() => reorder(-1)}>{t("moveEarlier")}</button>
            <button type="button" className={secondary} disabled={shots[shots.length - 1] === selected} onClick={() => reorder(1)}>{t("moveLater")}</button>
            <button type="button" className={secondary} disabled={starting} onClick={() => openCamera(selected.id)}>{t("retake")}</button>
            <button type="button" className={secondary} onClick={remove}>{t("deletePage")}</button>
            <button type="button" className={secondary} disabled={starting} onClick={() => openCamera(null)}>{t("addPage")}</button>
          </div>

          <button type="button" className={`${primary} w-full`} onClick={createPdf}>
            {progress ? t("exporting", progress) : t("createPdf")}
          </button>
          <p className="sr-only" aria-live="polite">{progress ? t("exporting", progress) : ""}</p>
          {result && <DownloadButton data={result} filename="scanned-document.pdf" label={t("download")} />}
        </fieldset>
      )}
    </ToolShell>
  );
}
