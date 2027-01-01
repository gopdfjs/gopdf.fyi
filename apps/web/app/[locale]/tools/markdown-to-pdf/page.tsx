"use client";

import { useCallback } from "react";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import HtmlPdfWorkbench from "@/app/components/HtmlPdfWorkbench";
import { markdownToHtml } from "@/lib/tools/markdownToPdf";

const SAMPLE = `# Hello, PDF

Write **Markdown** on the left — live preview on the right.

## Features

- GitHub-flavoured Markdown (tables, task lists, strikethrough)
- Code blocks with \`inline code\`
- Everything converts client-side; nothing leaves your browser

| Column | Value |
| ------ | ----- |
| One    | ✓     |
| Two    | ✓     |
`;

export default function MarkdownToPdfPage() {
    const { title, pageDesc, shortTitle } = useToolCatalog("markdown-to-pdf");
    const compile = useCallback((src: string) => markdownToHtml(src), []);

    return (
        <ToolShell title={title} description={pageDesc}>
            <HtmlPdfWorkbench
                messageKey="markdownToPdf"
                language="markdown"
                compile={compile}
                accept=".md,.markdown,.txt"
                initialSource={SAMPLE}
                downloadName="document.pdf"
                historyTool={shortTitle}
            />
        </ToolShell>
    );
}
