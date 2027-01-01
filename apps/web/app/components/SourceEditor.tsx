"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { markdown } from "@codemirror/lang-markdown";

type SourceEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language: "html" | "markdown";
  placeholder?: string;
};

export default function SourceEditor({ value, onChange, language, placeholder }: SourceEditorProps) {
  const extensions = useMemo(
    () => (language === "html" ? [html()] : [markdown()]),
    [language],
  );

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      height="100%"
      minHeight="300px"
      basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true }}
      className="h-full overflow-hidden rounded-xl border border-gray-200 text-sm [&_.cm-editor]:h-full"
      extensions={extensions}
    />
  );
}
