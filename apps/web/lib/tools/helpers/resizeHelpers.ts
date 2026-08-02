/** Millimeters to PDF points. */
export function mmToPt(mm: number): number {
  return mm * 2.8346;
}

export type PaperPresetId = "a4" | "letter" | "legal" | "tabloid" | "custom";
export type ResizeMode = "fit" | "fill" | "stretch";
export type ResizeScope = "uniform" | "perPage";

export type ResizeTarget =
  | { preset: Exclude<PaperPresetId, "custom"> }
  | { preset: "custom"; widthMm: number; heightMm: number };

export type ResizePdfOptions = {
  target: ResizeTarget;
  mode: ResizeMode;
  scope: ResizeScope;
};

export type PdfRect = { x: number; y: number; width: number; height: number };

export const PAPER_PRESETS: Record<
  Exclude<PaperPresetId, "custom">,
  { width: number; height: number; labelKey: string }
> = {
  a4: { width: 595.28, height: 841.89, labelKey: "a4" },
  letter: { width: 612, height: 792, labelKey: "letter" },
  legal: { width: 612, height: 1008, labelKey: "legal" },
  tabloid: { width: 792, height: 1224, labelKey: "tabloid" },
};

export function resolveTargetSize(target: ResizeTarget): { width: number; height: number } {
  if (target.preset === "custom") {
    return { width: mmToPt(target.widthMm), height: mmToPt(target.heightMm) };
  }
  const preset = PAPER_PRESETS[target.preset];
  return { width: preset.width, height: preset.height };
}

export function resolveTargetSizeForPage(
  target: ResizeTarget,
  srcW: number,
  srcH: number,
  scope: ResizeScope,
): { width: number; height: number } {
  const base = resolveTargetSize(target);
  if (scope === "uniform") return base;
  if (srcW > srcH) {
    return { width: base.height, height: base.width };
  }
  return base;
}

export function computeResizeDrawRect(
  mode: ResizeMode,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
): PdfRect {
  if (mode === "stretch") {
    return { x: 0, y: 0, width: targetW, height: targetH };
  }

  const scale =
    mode === "fit"
      ? Math.min(targetW / srcW, targetH / srcH)
      : Math.max(targetW / srcW, targetH / srcH);

  const width = srcW * scale;
  const height = srcH * scale;
  return {
    x: (targetW - width) / 2,
    y: (targetH - height) / 2,
    width,
    height,
  };
}
