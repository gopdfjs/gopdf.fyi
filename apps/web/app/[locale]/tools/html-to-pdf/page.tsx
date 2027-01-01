"use client";

import { useCallback } from "react";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import HtmlPdfWorkbench from "@/app/components/HtmlPdfWorkbench";
import { sanitizeHtml } from "@/lib/tools/htmlToPdf";

const SAMPLE = `<h1>Hello, PDF</h1>
<p>Paste or write HTML on the left — the preview on the right is exactly what gets converted.</p>
<ul>
  <li>Styled with inline CSS or &lt;style&gt; blocks</li>
  <li>Images load if the host allows cross-origin access</li>
  <li>Scripts are stripped for safety</li>
</ul>`;

export default function HtmlToPdfPage() {
    const { title, pageDesc, shortTitle } = useToolCatalog("html-to-pdf");
    const compile = useCallback(async (src: string) => sanitizeHtml(src), []);

    return (
        <ToolShell title={title} description={pageDesc}>
            <HtmlPdfWorkbench
                messageKey="htmlToPdf"
                language="html"
                compile={compile}
                accept=".html,.htm"
                initialSource={SAMPLE}
                downloadName="document.pdf"
                historyTool={shortTitle}
            />
        </ToolShell>
    );
}
