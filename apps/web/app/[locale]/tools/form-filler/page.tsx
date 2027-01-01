"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, ClipboardList, Loader2 } from "lucide-react";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfPageDimensions, renderPdfPageToCanvas } from "@/lib/pdfPageRender";
import { analyzePdf } from "@/lib/tools/understand";
import { useHistoryStore } from "@/lib/store";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  fillPdfForm,
  FormValidationError,
  initialValuesFromFields,
  listPdfFormFields,
  type FormFieldDescriptor,
  type FormFieldValues,
} from "@/lib/tools/formFiller";

const RENDER_SCALE = 1.25;

function pdfRectToOverlayStyle(
  widget: FormFieldDescriptor["widgets"][number],
  pageHeight: number,
  scale: number,
) {
  const left = widget.x * scale;
  const top = (pageHeight - widget.y - widget.height) * scale;
  return {
    left,
    top,
    width: widget.width * scale,
    height: widget.height * scale,
  };
}

export default function FormFillerPage() {
  const t = useTranslations("ToolPages.formFiller");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("form-filler");

  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<FormFieldDescriptor[]>([]);
  const [values, setValues] = useState<FormFieldValues>({});
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [flatten, setFlatten] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [error, setError] = useState("");
  const [activeField, setActiveField] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTask = useRef<{ cancel: () => void } | null>(null);

  const loadPdf = async (f: File) => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const buf = await f.arrayBuffer();
      const parsed = await listPdfFormFields(buf);
      if (parsed.length === 0) {
        setError(t("noFields"));
        setFile(null);
        return;
      }

      const analysis = await analyzePdf(f);
      const first = analysis.pageDetails[0];

      setFile(f);
      setFields(parsed);
      setValues(initialValuesFromFields(parsed));
      setPageCount(analysis.pages);
      setPageIndex(0);
      setPageSize({ width: first?.width ?? 0, height: first?.height ?? 0 });
    } catch {
      setError(t("loadError"));
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const renderPage = useCallback(async () => {
    if (!file || !canvasRef.current) return;

    const bytes = await fileToBytes(file);
    const rendered = await renderPdfPageToCanvas(bytes, pageIndex, RENDER_SCALE);
    const canvas = canvasRef.current;
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    canvas.getContext("2d")?.drawImage(rendered, 0, 0);
  }, [file, pageIndex]);

  useEffect(() => {
    if (file) void renderPage();
  }, [file, pageIndex, renderPage]);

  const setValue = (name: string, value: string | boolean) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setResult(null);
  };

  const focusFieldOnPage = (field: FormFieldDescriptor) => {
    const widget = field.widgets[0];
    if (widget) setPageIndex(widget.pageIndex);
    setActiveField(field.name);
  };

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const bytes = await fillPdfForm(file, values, { flatten }, fields);
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, flatten ? "-filled-flat.pdf" : "-filled.pdf"),
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } catch (err) {
      if (err instanceof FormValidationError) {
        setError(t("requiredError", { fields: err.missingFields.join(", ") }));
      } else {
        setError(t("applyError"));
      }
    } finally {
      setProcessing(false);
    }
  };

  const pageFields = fields.filter((f) =>
    f.widgets.some((w) => w.pageIndex === pageIndex),
  );

  const renderSidebarInput = (field: FormFieldDescriptor) => {
    const disabled = field.readOnly || field.kind === "button" || field.kind === "signature";
    const label = (
      <span className="text-xs font-semibold text-gray-700">
        {field.name}
        {field.required ? <span className="text-red-500 ml-0.5">*</span> : null}
        {field.readOnly ? (
          <span className="ml-1 text-[10px] uppercase text-gray-400">{t("readOnly")}</span>
        ) : null}
      </span>
    );

    if (field.kind === "checkbox") {
      return (
        <label key={field.name} className="flex items-center gap-2 py-2 border-b border-gray-100">
          <input
            type="checkbox"
            checked={values[field.name] === true}
            disabled={disabled}
            onChange={(e) => setValue(field.name, e.target.checked)}
            onFocus={() => focusFieldOnPage(field)}
          />
          {label}
        </label>
      );
    }

    if (field.kind === "radio" || field.kind === "dropdown" || field.kind === "optionList") {
      return (
        <div key={field.name} className="py-2 border-b border-gray-100 space-y-1">
          {label}
          <select
            className="w-full border rounded-lg px-2 py-1.5 text-sm"
            value={String(values[field.name] ?? "")}
            disabled={disabled}
            onChange={(e) => setValue(field.name, e.target.value)}
            onFocus={() => focusFieldOnPage(field)}
          >
            <option value="">{t("selectOption")}</option>
            {field.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (field.kind === "text" || field.kind === "unknown") {
      return (
        <div key={field.name} className="py-2 border-b border-gray-100 space-y-1">
          {label}
          {field.multiline ? (
            <textarea
              className="w-full border rounded-lg px-2 py-1.5 text-sm min-h-[4rem]"
              value={String(values[field.name] ?? "")}
              disabled={disabled}
              onChange={(e) => setValue(field.name, e.target.value)}
              onFocus={() => focusFieldOnPage(field)}
            />
          ) : (
            <input
              type="text"
              className="w-full border rounded-lg px-2 py-1.5 text-sm"
              value={String(values[field.name] ?? "")}
              disabled={disabled}
              onChange={(e) => setValue(field.name, e.target.value)}
              onFocus={() => focusFieldOnPage(field)}
            />
          )}
        </div>
      );
    }

    return (
      <div key={field.name} className="py-2 border-b border-gray-100 text-xs text-gray-400">
        {field.name} ({field.kind})
      </div>
    );
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <div className="space-y-4">
          <DropZone onFiles={([f]) => void loadPdf(f)} />
          {loading && (
            <p className="text-center text-sm text-gray-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("scanning")}
            </p>
          )}
          {error && <p className="text-center text-sm text-red-500">{error}</p>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setFields([]);
                setResult(null);
                setError("");
              }}
              className="text-red-400 hover:text-red-600 text-sm ml-4"
            >
              {tc("remove")}
            </button>
          </div>

          <div className="grid lg:grid-cols-[minmax(220px,280px)_1fr] gap-6">
            <aside className="border rounded-xl p-4 bg-gray-50 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center gap-2 mb-3 text-gray-800 font-semibold text-sm">
                <ClipboardList className="w-4 h-4" />
                {t("fieldsTitle", { count: fields.length })}
              </div>
              {fields.map(renderSidebarInput)}
            </aside>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pageIndex <= 0}
                    onClick={() => setPageIndex((p) => p - 1)}
                    className="p-2 rounded-lg border disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-gray-600">
                    {t("pageIndicator", { current: pageIndex + 1, total: pageCount })}
                  </span>
                  <button
                    type="button"
                    disabled={pageIndex >= pageCount - 1}
                    onClick={() => setPageIndex((p) => p + 1)}
                    className="p-2 rounded-lg border disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={flatten}
                    onChange={(e) => setFlatten(e.target.checked)}
                  />
                  {t("flattenLabel")}
                </label>
              </div>

              <div className="relative inline-block border rounded-lg overflow-hidden bg-white shadow-sm">
                <canvas ref={canvasRef} className="block max-w-full h-auto" />
                <div className="absolute inset-0 pointer-events-none">
                  {pageFields.flatMap((field) =>
                    field.widgets
                      .filter((w) => w.pageIndex === pageIndex)
                      .map((widget, idx) => {
                        const style = pdfRectToOverlayStyle(
                          widget,
                          pageSize.height,
                          RENDER_SCALE,
                        );
                        const disabled =
                          field.readOnly ||
                          field.kind === "button" ||
                          field.kind === "signature";
                        const isActive = activeField === field.name;

                        if (field.kind === "checkbox") {
                          return (
                            <input
                              key={`${field.name}-${idx}`}
                              type="checkbox"
                              className="absolute pointer-events-auto accent-[#f97316]"
                              style={style}
                              checked={values[field.name] === true}
                              disabled={disabled}
                              onChange={(e) => setValue(field.name, e.target.checked)}
                              onFocus={() => setActiveField(field.name)}
                            />
                          );
                        }

                        if (
                          field.kind === "radio" ||
                          field.kind === "dropdown" ||
                          field.kind === "optionList"
                        ) {
                          return (
                            <select
                              key={`${field.name}-${idx}`}
                              className={`absolute pointer-events-auto text-xs border rounded bg-white/90 ${
                                isActive ? "ring-2 ring-[#f97316]" : ""
                              }`}
                              style={style}
                              value={String(values[field.name] ?? "")}
                              disabled={disabled}
                              onChange={(e) => setValue(field.name, e.target.value)}
                              onFocus={() => setActiveField(field.name)}
                            >
                              <option value="" />
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          );
                        }

                        return (
                          <input
                            key={`${field.name}-${idx}`}
                            type="text"
                            className={`absolute pointer-events-auto text-xs px-1 border rounded bg-white/90 ${
                              isActive ? "ring-2 ring-[#f97316]" : ""
                            }`}
                            style={style}
                            value={String(values[field.name] ?? "")}
                            disabled={disabled}
                            onChange={(e) => setValue(field.name, e.target.value)}
                            onFocus={() => setActiveField(field.name)}
                          />
                        );
                      }),
                  )}
                </div>
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="button"
            onClick={() => void run()}
            disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {processing ? t("filling") : t("fillAction")}
          </button>

          {result && (
            <DownloadButton
              data={result}
              filename={flatten ? "filled-flat.pdf" : "filled.pdf"}
              label={t("downloadFilled")}
            />
          )}
        </div>
      )}
    </ToolShell>
  );
}
