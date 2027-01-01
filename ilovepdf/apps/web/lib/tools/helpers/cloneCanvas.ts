/** Copy canvas pixels so cache eviction cannot zero out consumer-owned refs. */
export function cloneCanvas(source: HTMLCanvasElement | null): HTMLCanvasElement | null {
  if (!source || source.width === 0 || source.height === 0) return null;
  const clone = document.createElement("canvas");
  clone.width = source.width;
  clone.height = source.height;
  clone.getContext("2d")?.drawImage(source, 0, 0);
  return clone;
}
