import { useState } from "react";
import { Markdown } from "@/components/CmsArticle";
import { uploadMedia } from "@/integrations/api/media.api";
import { inputCls } from "./ui";

/**
 * Shared Markdown editor used by the main page body and every additional
 * section, so both support the same formatting, image insertion and preview.
 */
export function MarkdownEditor({
  label = "Content",
  value,
  onChange,
  rows = 18,
  placeholder,
  onError,
}: {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
  onError: (message: string) => void;
}) {
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function onImage(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadMedia(file);
      const alt =
        file.name
          .replace(/[[\]()]/g, " ")
          .replace(/\s+/g, " ")
          .trim() || "image";
      const separator = value.trim() ? "\n\n" : "";
      onChange(`${value.trimEnd()}${separator}![${alt}](${url})\n`);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        <span>{label} (Markdown: ## heading, **bold**, - list, [link](/contact))</span>
        <span className="flex flex-wrap gap-2">
          <label className="cursor-pointer rounded-full border bg-card px-3 py-1 font-semibold hover:bg-secondary">
            {uploading ? "Uploading…" : "Insert image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={onImage}
            />
          </label>
          <button
            type="button"
            onClick={() => setPreview((current) => !current)}
            className="rounded-full border bg-card px-3 py-1 font-semibold hover:bg-secondary"
          >
            {preview ? "Edit" : "Preview"}
          </button>
        </span>
      </div>
      {preview ? (
        <div className="mt-2 min-h-64 rounded-xl border bg-background p-4">
          <Markdown>{value}</Markdown>
        </div>
      ) : (
        <textarea
          rows={rows}
          className={`${inputCls} mt-2 font-mono`}
          value={value}
          placeholder={placeholder}
          aria-label={`${label} Markdown`}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
