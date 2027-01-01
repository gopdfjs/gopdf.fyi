import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScanToPdfPage from "@/app/[locale]/tools/scan-to-pdf/page";
import CropEditor from "@/app/components/CropEditor";

vi.mock("@/lib/tools/scanToPdf", async (original) => ({
  ...(await original<typeof import("@/lib/tools/scanToPdf")>()),
  detectDocumentQuad: () => null,
  processScanPage: async () => new Blob(),
}));
vi.mock("@/app/components/ReportIssueButton", () => ({ default: () => null }));

const stop = vi.fn();
const getUserMedia = vi.fn();
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const stream = () => ({ getTracks: () => [{ stop }], getVideoTracks: () => [] });

describe("scan to PDF page", () => {
  beforeEach(() => {
    stop.mockClear();
    getUserMedia.mockReset().mockImplementation(async () => stream());
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", { configurable: true, get: () => 64 });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", { configurable: true, get: () => 48 });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
      getImageData: () => ({ width: 64, height: 48, data: new Uint8ClampedArray() }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(new Blob(["x"])));
  });
  afterEach(() => vi.restoreAllMocks());

  it("does not request the camera on load", () => {
    render(<ScanToPdfPage />);
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it.each([
    ["NotAllowedError", "denied"],
    ["NotFoundError", "noDevice"],
  ])("explains %s and allows retry", async (name, key) => {
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error(), { name }));
    render(<ScanToPdfPage />);
    click("startCamera");
    expect(await screen.findByRole("alert")).toHaveTextContent(key);
    click("startCamera");
    await screen.findByRole("button", { name: "capture" });
  });

  it("releases tracks on stop, capture and unmount, including a late stream", async () => {
    const view = render(<ScanToPdfPage />);
    click("startCamera");
    await screen.findByRole("button", { name: "capture" });
    click("stopCamera");
    expect(stop).toHaveBeenCalledTimes(1);
    click("startCamera");
    await screen.findByRole("button", { name: "capture" });
    click("capture");
    await screen.findByRole("button", { name: "addPage" });
    expect(stop).toHaveBeenCalledTimes(2);

    let resolve!: (value: unknown) => void;
    getUserMedia.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    click("addPage");
    view.unmount();
    resolve(stream());
    await waitFor(() => expect(stop).toHaveBeenCalledTimes(3));
  });

  it("keeps queued pages when the camera is denied, and deletes on request", async () => {
    render(<ScanToPdfPage />);
    click("startCamera");
    await screen.findByRole("button", { name: "capture" });
    click("capture");
    await screen.findByRole("button", { name: "addPage" });
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error(), { name: "NotAllowedError" }));
    click("addPage");
    expect(await screen.findByRole("alert")).toHaveTextContent("denied");
    expect(screen.getAllByRole("button", { name: "pageLabel" })).toHaveLength(1);
    click("deletePage");
    expect(screen.queryByRole("button", { name: "pageLabel" })).toBeNull();
  });
});

describe("crop handles", () => {
  it("nudges a corner from the keyboard and ignores moves out of bounds", () => {
    const onChange = vi.fn();
    render(<CropEditor url="blob:x" width={101} height={101} crop={null} candidate={null} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "topLeft" }), { key: "ArrowRight" });
    expect(onChange.mock.calls[0][0].corners[0]).toEqual({ x: 1, y: 0 });
    fireEvent.keyDown(screen.getByRole("button", { name: "topLeft" }), { key: "ArrowLeft" });
    expect(onChange.mock.calls[1][0].corners[0]).toEqual({ x: 0, y: 0 });
  });
});
