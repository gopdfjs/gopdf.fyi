# RFC 0058 - Compress PDF: Client-Side Optimization

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective
Achieve significant file size reduction for PDF documents entirely within the browser, addressing the current stub implementation which only performs a basic save operation.

## 2. Technical Specification
- **Core Library**: `@pdf-lib/pdf-lib`
- **Processing Logic**:
    - **Image Downsampling**: Iterate through the PDF's internal object graph to find `XObject` representations of images. Use the HTML5 `<canvas>` API to resize high-resolution images down to a target DPI (e.g., 144 DPI for "Recommended" or 72 DPI for "Extreme").
    - **Re-encoding**: Convert the downsampled images into lossy JPEG format (e.g., quality 0.7 or 0.8) to maximize size reduction.
    - **Garbage Collection**: Ensure `updateMetadata: false` and `useObjectStreams: true` are used during the `save()` operation to prune unreferenced objects.

## 3. User Experience & Interface
- Ensure the progress bar clearly reflects the multi-step process (Analyzing -> Compressing Images -> Finalizing).
- Display the actual megabytes saved and the percentage reduction upon completion.

## 4. Verification & Success Criteria
- [ ] Processing a 10MB PDF with embedded 300 DPI images results in a >50% size reduction on the "Recommended" setting.
- [ ] Text elements and vector paths are completely unaffected by the compression process.
