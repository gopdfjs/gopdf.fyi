"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { mergePdfs } from "@/lib/tools/merge";
import FileThumbnail from "@/app/components/FileThumbnail";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

interface SortableItemProps {
  file: File;
  id: string;
  onRemove: () => void;
}

function SortableFileCard({ file, id, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <FileThumbnail file={file} onRemove={onRemove} />
      <div
        {...attributes}
        {...listeners}
        className="absolute bottom-1 right-1 p-1 bg-white/80 rounded border cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical className="w-3.5 h-3.5 text-gray-400" />
      </div>
    </div>
  );
}

export default function MergePage() {
  const t = useTranslations("ToolPages.merge");
  const { title, pageDesc, shortTitle } = useToolCatalog("merge");
  const [files, setFiles] = useState<{ file: File; id: string }[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const addFiles = (newFiles: File[]) => {
    const validFiles = newFiles
      .filter((f) => f.type === "application/pdf")
      .map((f) => ({ file: f, id: Math.random().toString(36).substr(2, 9) }));
    setFiles((prev) => [...prev, ...validFiles]);
    setResult(null);
  };

  const remove = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setFiles((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const run = async () => {
    if (files.length < 2) return;
    setProcessing(true);
    try {
      const bytes = await mergePdfs(files.map((f) => f.file));
      setResult(bytes);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "merged.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      <DropZone onFiles={addFiles} multiple label={t("dropLabel")} />

      {files.length > 0 && (
        <div className="mt-8">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={files.map((f) => f.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {files.map((f) => (
                  <SortableFileCard key={f.id} id={f.id} file={f.file} onRemove={() => remove(f.id)} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {files.length >= 2 && (
        <button
          onClick={run}
          disabled={processing}
          className="mt-8 w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all disabled:shadow-none flex items-center justify-center gap-2"
        >
          {processing ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {t("mergingCount", { count: files.length })}
            </>
          ) : (
            t("mergeCount", { count: files.length })
          )}
        </button>
      )}

      {result && (
        <div className="mt-6">
          <DownloadButton data={result} filename="merged.pdf" label={t("downloadMerged")} />
        </div>
      )}
    </ToolShell>
  );
}
