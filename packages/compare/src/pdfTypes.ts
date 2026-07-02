/** Minimal pdf.js surface used by compare — avoids coupling to a specific pdfjs-dist version. */
export type ComparePdfPage = {
    getViewport: (params: { scale: number }) => { width: number; height: number };
    render: (params: {
        canvas: HTMLCanvasElement;
        canvasContext: CanvasRenderingContext2D;
        viewport: ReturnType<ComparePdfPage["getViewport"]>;
    }) => { promise: Promise<void> };
    getTextContent: (params: {
        includeMarkedContent: boolean;
    }) => Promise<{ items: CompareTextContentItem[] }>;
};

export type ComparePdfDocument = {
    numPages: number;
    getPage: (pageNumber: number) => Promise<ComparePdfPage>;
};

export type CompareTextContentItem = {
    str?: string;
    transform?: number[];
    width?: number;
};
