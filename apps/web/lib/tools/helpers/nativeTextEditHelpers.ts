/** Mask-and-overlay edit applied in PDF user space. */
export interface NativeTextEdit {
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  text: string;
  color?: { r: number; g: number; b: number };
  bold?: boolean;
}

/** Map extracted run geometry plus edited copy into a native edit payload. */
export function buildNativeTextEdit(
  run: {
    pageIndex: number;
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
  },
  text: string,
  style?: { fontSize?: number; color?: { r: number; g: number; b: number }; bold?: boolean },
): NativeTextEdit {
  return {
    pageIndex: run.pageIndex,
    x: run.x,
    y: run.y,
    width: run.width,
    height: run.height,
    fontSize: style?.fontSize ?? run.fontSize,
    text,
    color: style?.color,
    bold: style?.bold,
  };
}
