import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Trash2, Upload } from "lucide-react";
import { adminRequest } from "@/integrations/api/client";
import { uploadMedia } from "@/integrations/api/media.api";
import {
  Card,
  CardHeader,
  EmptyState,
  FilterSelect,
  Pagination,
  SearchInput,
  Toolbar,
  usePagination,
} from "./ui";

type MediaFile = { name: string };

export function MediaPanel() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("name");

  async function load() {
    const { data } = await adminRequest<{ data: MediaFile[] }>("/media");
    setFiles(data);
  }
  useEffect(() => {
    void load();
  }, []);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setMsg(null);
    try {
      await uploadMedia(f);
      await load();
      setMsg(`Uploaded ${f.name}.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
    setBusy(false);
    e.target.value = "";
  }

  async function remove(name: string) {
    if (!confirm("Delete this image? Pages using it will show a broken image.")) return;
    await adminRequest(`/media/${encodeURIComponent(name)}`, { method: "DELETE" });
    void load();
  }

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(`/media/${name}`);
      setCopied(name);
      window.setTimeout(() => setCopied((current) => (current === name ? null : current)), 1500);
    } catch {
      setMsg("Could not copy the URL. Select it manually instead.");
    }
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...files]
      .filter((f) => f.name.toLowerCase().includes(needle))
      .sort((a, b) =>
        sort === "name" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
      );
  }, [files, q, sort]);

  const pager = usePagination(filtered, { perPage: 10, resetKey: `${q}|${sort}` });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Media library"
          description={`${files.length} images stored in the private CMS bucket. Copy an address and paste it into a page's hero image or body as ![alt text](/media/…).`}
          actions={
            <label className="btn-primary cursor-pointer !px-4 !py-2 text-sm">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {busy ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onUpload}
                disabled={busy}
              />
            </label>
          }
        />
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search images by filename" />
          <FilterSelect
            label="Sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: "name", label: "Name A–Z" },
              { value: "name-desc", label: "Name Z–A" },
            ]}
          />
        </Toolbar>
        {msg && (
          <p role="status" className="mx-4 mb-3 rounded-lg bg-secondary px-3 py-2 text-sm">
            {msg}
          </p>
        )}
        {pager.visible.length ? (
          <div className="grid gap-4 px-4 pb-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {pager.visible.map((f) => (
              <div key={f.name} className="overflow-hidden rounded-2xl border bg-card">
                <img
                  src={`/media/${f.name}`}
                  alt={f.name}
                  loading="lazy"
                  className="aspect-square w-full bg-secondary object-cover"
                />
                <div className="space-y-2 p-3 text-xs">
                  <p className="truncate font-medium" title={f.name}>
                    {f.name}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void copy(f.name)}
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-1 font-semibold hover:bg-secondary"
                    >
                      {copied === f.name ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" /> Copy URL
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(f.name)}
                      aria-label={`Delete ${f.name}`}
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-1 font-semibold text-destructive hover:bg-secondary"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title={files.length ? "No images match your search" : "No images yet"}
            description={
              files.length
                ? "Try a different filename."
                : "Upload an image to use it in pages and posts."
            }
          />
        )}
        <Pagination pager={pager} label="images" />
      </Card>
    </div>
  );
}
