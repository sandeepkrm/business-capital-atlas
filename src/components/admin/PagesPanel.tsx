import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminDelete, adminList, adminSave } from "@/integrations/api/admin.api";
import { MarkdownEditor } from "./MarkdownEditor";
import { services, type Service } from "@/lib/services";
import { facts } from "@/lib/menu";
import { uploadMedia } from "@/integrations/api/media.api";
import type { CmsCtaConfig, CmsFaq, CmsHeroConfig, CmsSection } from "@/lib/cms-types";
import { DEFAULT_CTA, DEFAULT_HERO, DEFAULT_SECTION_COLOR } from "@/lib/cms-defaults";
import { safeHexColor } from "@/lib/cms-utils";
import { CtaEditor, FaqEditor, HeroActionsEditor, SectionsEditor } from "./PageBuilderFields";
import {
  Badge,
  Card,
  CardHeader,
  DataTable,
  Field,
  FilterSelect,
  Pagination,
  SearchInput,
  Toolbar,
  inputCls,
  usePagination,
  type Column,
} from "./ui";

type Row = {
  id?: string;
  kind: "page" | "post";
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  eyebrow: string | null;
  excerpt: string | null;
  body: string;
  hero_image_url: string | null;
  category: string | null;
  author: string | null;
  published: boolean;
  published_at: string | null;
  hero?: CmsHeroConfig | null;
  cta?: CmsCtaConfig | null;
  faqs?: CmsFaq[] | null;
  sections?: CmsSection[] | null;
  updated_at?: string;
};

const input = inputCls;

const empty = (kind: Row["kind"]): Row => ({
  kind,
  slug: "",
  title: "",
  seo_title: "",
  seo_description: "",
  eyebrow: "",
  excerpt: "",
  body: "",
  hero_image_url: "",
  category: "",
  author: kind === "post" ? "FundingCompany team" : "",
  published: false,
  published_at: null,
  hero: { ...DEFAULT_HERO, highlights: [...DEFAULT_HERO.highlights] },
  cta: { ...DEFAULT_CTA },
  faqs: [],
  sections: [],
});

const cleanText = (value?: string | null): string | null => {
  const trimmed = (value ?? "").trim();
  return trimmed || null;
};

function normalizeHero(hero?: CmsHeroConfig | null): CmsHeroConfig {
  return {
    primary_label: cleanText(hero?.primary_label),
    primary_url: cleanText(hero?.primary_url),
    secondary_label: cleanText(hero?.secondary_label),
    secondary_url: cleanText(hero?.secondary_url),
    highlights: (hero?.highlights ?? []).map((item) => item.trim()).filter(Boolean),
  };
}

function normalizeCta(cta?: CmsCtaConfig | null): CmsCtaConfig {
  return {
    eyebrow: cleanText(cta?.eyebrow),
    heading: cleanText(cta?.heading),
    description: cleanText(cta?.description),
    button_label: cleanText(cta?.button_label),
    button_url: cleanText(cta?.button_url),
  };
}

function normalizeFaqs(faqs?: CmsFaq[] | null): CmsFaq[] {
  return (faqs ?? [])
    .map((faq) => ({
      question: (faq.question ?? "").trim(),
      answer: (faq.answer ?? "").trim(),
    }))
    .filter((faq) => faq.question && faq.answer);
}

function normalizeSections(sections?: CmsSection[] | null): CmsSection[] {
  return (sections ?? [])
    .map((section) => ({
      eyebrow: cleanText(section.eyebrow),
      heading: cleanText(section.heading),
      content: cleanText(section.content),
      image_url: cleanText(section.image_url),
      background_color: safeHexColor(section.background_color, DEFAULT_SECTION_COLOR),
      image_position: section.image_position === "left" ? ("left" as const) : ("right" as const),
      cta_label: cleanText(section.cta_label),
      cta_url: cleanText(section.cta_url),
    }))
    .filter((section) => section.heading || section.content || section.image_url);
}

function withPageDefaults(row: Row): Row {
  const hero = row.hero
    ? {
        ...DEFAULT_HERO,
        ...row.hero,
        highlights: row.hero.highlights ?? [...DEFAULT_HERO.highlights],
      }
    : { ...DEFAULT_HERO, highlights: [...DEFAULT_HERO.highlights] };
  return {
    ...row,
    hero,
    cta: { ...DEFAULT_CTA, ...(row.cta ?? {}) },
    faqs: row.faqs ?? [],
    sections: row.sections ?? [],
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const updatedLabel = (r: Row) => {
  if (!r.updated_at) return "—";
  const d = new Date(r.updated_at);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

function serviceToMarkdown(s: Service) {
  const f = facts[s.slug];
  return [
    s.intro,
    "",
    f
      ? `**Typical amounts:** ${f[0]} · **Typical terms:** ${f[1]} · **Security:** ${f[2]} · **Speed:** ${f[3]}`
      : "",
    "",
    `## What can ${s.name.toLowerCase()} be used for?`,
    ...s.uses.map((u) => `- ${u}`),
    "",
    `## Types of ${s.name.toLowerCase()}`,
    ...s.types.map((t) => `### ${t.t}\n\n${t.d}\n`),
    "## What lenders consider",
    ...s.considerations.map((c) => `- **${c.t}:** ${c.d}`),
    "",
    "## Costs, repayments and risks",
    s.costs,
  ].join("\n");
}

export function PagesPanel({ kind }: { kind: "page" | "post" }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [listMsg, setListMsg] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("updated");
  const [template, setTemplate] = useState("");
  // True once the slug carries a value the admin chose (existing row, imported
  // template, or manual typing). While false, the slug mirrors the title.
  const [slugEdited, setSlugEdited] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const label = kind === "post" ? "post" : "page";
  const editorOpen = edit !== null;

  const load = useCallback(async () => {
    const data = await adminList<Row>(`pages?kind=${kind}`);
    setRows((data ?? []) as Row[]);
  }, [kind]);

  useEffect(() => {
    void load();
    setEdit(null);
    setSlugEdited(false);
    setTemplate("");
    setMsg(null);
  }, [kind, load]);

  useEffect(() => {
    if (editorOpen) formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [editorOpen]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...rows]
      .filter((r) =>
        status === "all" ? true : status === "published" ? r.published : !r.published,
      )
      .filter((r) => {
        if (!needle) return true;
        return [r.title, r.slug]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title);
        const at = a.updated_at ? new Date(a.updated_at).getTime() : 0;
        const bt = b.updated_at ? new Date(b.updated_at).getTime() : 0;
        return bt - at;
      });
  }, [rows, q, status, sort]);

  const pager = usePagination(filtered, { perPage: 10, resetKey: `${q}|${status}|${sort}` });

  function startNew() {
    setEdit(empty(kind));
    setSlugEdited(false);
    setTemplate("");
    setMsg(null);
    setListMsg(null);
  }

  function startEdit(row: Row) {
    setEdit(withPageDefaults(row));
    setSlugEdited(true);
    setMsg(null);
    setListMsg(null);
  }

  function closeEditor() {
    setEdit(null);
    setMsg(null);
  }

  async function save() {
    if (!edit) return;
    if (!edit.title || !edit.slug) {
      setMsg("Title and URL slug are required.");
      return;
    }
    const row = {
      ...edit,
      slug: slugify(edit.slug),
      published_at: edit.published
        ? (edit.published_at ?? new Date().toISOString().slice(0, 19).replace("T", " "))
        : edit.published_at,
      hero: normalizeHero(edit.hero),
      cta: normalizeCta(edit.cta),
      faqs: normalizeFaqs(edit.faqs),
      sections: normalizeSections(edit.sections),
    };
    for (const k of [
      "seo_title",
      "seo_description",
      "eyebrow",
      "excerpt",
      "hero_image_url",
      "category",
      "author",
    ] as const)
      if (!row[k]) row[k] = null;
    let data: Row;
    try {
      data = await adminSave<Row>("pages", row as unknown as Record<string, unknown>, row.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Save failed.";
      setMsg(message.includes("unique") ? "That URL slug is already used." : message);
      return;
    }
    setListMsg(`Saved “${data.title || row.title}”.`);
    setEdit(null);
    setMsg(null);
    void load();
  }

  async function remove(row: Row) {
    if (!row.id) return;
    if (!confirm("Delete this permanently?")) return;
    await adminDelete("pages", row.id);
    if (edit?.id === row.id) setEdit(null);
    setListMsg(`Deleted “${row.title || label}”.`);
    void load();
  }

  async function onHero(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !edit) return;
    try {
      const url = await uploadMedia(f);
      setEdit({ ...edit, hero_image_url: url });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  }

  function importService(slug: string) {
    const s = services.find((x) => x.slug === slug);
    if (!s || !edit) return;
    setSlugEdited(true);
    setEdit({
      ...edit,
      slug: s.slug,
      title: s.h1,
      eyebrow: s.eyebrow,
      excerpt: s.description,
      seo_title: s.title,
      seo_description: s.description,
      body: serviceToMarkdown(s),
      faqs: s.faqs.map((faq) => ({ question: faq.q, answer: faq.a })),
    });
  }

  const publicUrl = (r: Row) => (r.kind === "post" ? `/blog/${r.slug}` : `/${r.slug}`);

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Title",
      cell: (r) => (
        <div className="min-w-0 max-w-[26rem]">
          <p className="truncate font-semibold">{r.title || "(untitled)"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {r.excerpt || r.eyebrow || (r.kind === "post" ? r.author || "Blog post" : "CMS page")}
          </p>
        </div>
      ),
    },
    {
      key: "slug",
      header: "URL",
      cell: (r) => (
        <a
          href={publicUrl(r)}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1 font-mono text-xs text-signal hover:underline"
        >
          {publicUrl(r)}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      ),
      className: "hidden md:table-cell",
      headClassName: "hidden md:table-cell",
    },
    ...(kind === "post"
      ? [
          {
            key: "category",
            header: "Category",
            cell: (r: Row) => <span className="text-muted-foreground">{r.category || "—"}</span>,
            className: "hidden lg:table-cell",
            headClassName: "hidden lg:table-cell",
          },
        ]
      : []),
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.published ? "success" : "warning"}>
          {r.published ? "Published" : "Draft"}
        </Badge>
      ),
    },
    {
      key: "updated",
      header: "Updated",
      cell: (r) => (
        <span className="whitespace-nowrap text-muted-foreground">{updatedLabel(r)}</span>
      ),
      className: "hidden sm:table-cell",
      headClassName: "hidden sm:table-cell",
    },
    {
      key: "actions",
      header: "",
      headClassName: "text-right",
      className: "text-right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => startEdit(r)}
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold hover:bg-secondary"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
          </button>
          <button
            type="button"
            onClick={() => void remove(r)}
            aria-label={`Delete ${r.title || label}`}
            className="grid h-8 w-8 place-items-center rounded-lg border text-destructive hover:bg-secondary"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={kind === "post" ? "Blog posts" : "Pages"}
          description={`${rows.length} ${kind === "post" ? "posts" : "pages"} · ${
            rows.filter((r) => r.published).length
          } published. ${
            kind === "post"
              ? "Articles shown on the blog."
              : "CMS pages that can replace built-in content."
          }`}
          actions={
            edit ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={edit.published ? "success" : "warning"}>
                  {edit.published ? "Published" : "Draft"}
                </Badge>
                <button
                  type="button"
                  onClick={closeEditor}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
                >
                  <X className="h-4 w-4" aria-hidden="true" /> Back to all
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startNew}
                className="btn-primary !px-3 !py-1.5 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add new
              </button>
            )
          }
        />

        {!edit && (
          <>
            <Toolbar>
              <SearchInput
                value={q}
                onChange={setQ}
                placeholder={`Search ${kind === "post" ? "posts" : "pages"} by title or slug`}
              />
              <FilterSelect
                label="Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "published", label: "Published" },
                  { value: "draft", label: "Drafts" },
                ]}
              />
              <FilterSelect
                label="Sort"
                value={sort}
                onChange={setSort}
                options={[
                  { value: "updated", label: "Last updated" },
                  { value: "title", label: "Title A–Z" },
                ]}
              />
            </Toolbar>

            {listMsg && (
              <p role="status" className="mx-4 mb-3 rounded-lg bg-secondary px-3 py-2 text-sm">
                {listMsg}
              </p>
            )}
          </>
        )}

        {edit && (
          <div ref={formRef} className="scroll-mt-24 border-y bg-secondary/25">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b px-5 py-4">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">
                  {edit.id ? `Edit ${label}` : `Add new ${label}`}
                </h3>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {edit.slug
                    ? publicUrl({ ...edit, slug: slugify(edit.slug) })
                    : `Fill in the ${label} details below, then save to add it to the list.`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" /> Close
              </button>
            </div>

            <div className="space-y-6 p-5">
              {msg && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                >
                  {msg}
                </p>
              )}

              {kind === "page" && !edit.id && (
                <Field label="Start from built-in page (optional)">
                  <select
                    className={input}
                    value={template}
                    onChange={(e) => {
                      setTemplate(e.target.value);
                      importService(e.target.value);
                    }}
                  >
                    <option value="">— Blank page —</option>
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              <section className="grid gap-4 md:grid-cols-2">
                <Field label="Title / H1 *">
                  <input
                    className={input}
                    value={edit.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      // Keep the slug in sync with the title until the admin sets
                      // one themselves; never rewrite the slug of a saved row.
                      const autoSlug = !edit.id && !slugEdited;
                      setEdit({
                        ...edit,
                        title,
                        slug: autoSlug ? slugify(title) : edit.slug,
                      });
                    }}
                  />
                </Field>
                <Field
                  label={
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span>URL slug *</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {publicUrl({ ...edit, slug: slugify(edit.slug) })}
                      </span>
                    </span>
                  }
                >
                  <input
                    className={input}
                    value={edit.slug}
                    onChange={(e) => {
                      const slug = e.target.value;
                      // Clearing the field hands control back to the title.
                      setSlugEdited(slug.trim() !== "");
                      setEdit({ ...edit, slug });
                    }}
                  />
                </Field>
                <Field label="Eyebrow label">
                  <input
                    className={input}
                    value={edit.eyebrow ?? ""}
                    onChange={(e) => setEdit({ ...edit, eyebrow: e.target.value })}
                  />
                </Field>
                {kind === "post" ? (
                  <Field label="Category">
                    <input
                      className={input}
                      value={edit.category ?? ""}
                      onChange={(e) => setEdit({ ...edit, category: e.target.value })}
                    />
                  </Field>
                ) : (
                  <div />
                )}
                <Field label="Intro / excerpt" className="md:col-span-2">
                  <textarea
                    rows={2}
                    className={input}
                    value={edit.excerpt ?? ""}
                    onChange={(e) => setEdit({ ...edit, excerpt: e.target.value })}
                  />
                </Field>
              </section>

              <section className="grid gap-4 md:grid-cols-2">
                <Field
                  label={
                    <span className="flex justify-between gap-2">
                      <span>SEO title</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {(edit.seo_title ?? "").length}/60
                      </span>
                    </span>
                  }
                >
                  <input
                    className={input}
                    value={edit.seo_title ?? ""}
                    onChange={(e) => setEdit({ ...edit, seo_title: e.target.value })}
                  />
                </Field>
                <Field
                  label={
                    <span className="flex justify-between gap-2">
                      <span>Meta description</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {(edit.seo_description ?? "").length}/160
                      </span>
                    </span>
                  }
                >
                  <input
                    className={input}
                    value={edit.seo_description ?? ""}
                    onChange={(e) => setEdit({ ...edit, seo_description: e.target.value })}
                  />
                </Field>
                {kind === "post" && (
                  <Field label="Author">
                    <input
                      className={input}
                      value={edit.author ?? ""}
                      onChange={(e) => setEdit({ ...edit, author: e.target.value })}
                    />
                  </Field>
                )}
                <div className="text-sm font-medium">
                  <span className="mb-1 block">Hero image</span>
                  <div className="flex flex-wrap items-center gap-3">
                    {edit.hero_image_url && (
                      <img
                        src={edit.hero_image_url}
                        alt=""
                        className="h-12 w-20 rounded-lg object-cover"
                      />
                    )}
                    <label className="cursor-pointer rounded-full border bg-card px-3 py-1.5 font-semibold hover:bg-secondary">
                      Upload
                      <input type="file" accept="image/*" className="hidden" onChange={onHero} />
                    </label>
                    {edit.hero_image_url && (
                      <button
                        type="button"
                        onClick={() => setEdit({ ...edit, hero_image_url: "" })}
                        className="text-xs text-muted-foreground hover:text-destructive"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </section>

              <MarkdownEditor
                label="Content"
                value={edit.body}
                rows={18}
                onChange={(body) => setEdit({ ...edit, body })}
                onError={setMsg}
              />

              <div className="space-y-4">
                <div>
                  <h4 className="font-display text-base font-semibold">Page sections</h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Build the rest of the page: hero actions, a full-width CTA, FAQs and any number
                    of alternating image/content sections.
                  </p>
                </div>
                <HeroActionsEditor
                  value={edit.hero ?? {}}
                  onChange={(hero) => setEdit({ ...edit, hero })}
                />
                <CtaEditor value={edit.cta ?? {}} onChange={(cta) => setEdit({ ...edit, cta })} />
                <FaqEditor
                  value={edit.faqs ?? []}
                  onChange={(faqs) => setEdit({ ...edit, faqs })}
                />
                <SectionsEditor
                  value={edit.sections ?? []}
                  onChange={(sections) => setEdit({ ...edit, sections })}
                  onError={setMsg}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t px-5 py-4">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={edit.published}
                  onChange={(e) => setEdit({ ...edit, published: e.target.checked })}
                />
                Published
              </label>
              <button onClick={() => void save()} className="btn-primary !py-2">
                Save
              </button>
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-full border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary"
              >
                Cancel
              </button>
              {edit.id && edit.published && (
                <a
                  href={publicUrl(edit)}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary"
                >
                  View live <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {edit.id && (
                <button
                  type="button"
                  onClick={() => void remove(edit)}
                  className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-destructive"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                </button>
              )}
            </div>
          </div>
        )}

        {!edit && (
          <>
            <DataTable
              columns={columns}
              rows={pager.visible}
              getKey={(r) => r.id ?? r.slug}
              empty={
                rows.length
                  ? "No entries match these filters. Try clearing the search or status filter."
                  : `No ${kind === "post" ? "posts" : "pages"} yet. Use the Add new button to create the first one.`
              }
              minWidth="min-w-[820px]"
            />
            <Pagination pager={pager} label={kind === "post" ? "posts" : "pages"} />
          </>
        )}
      </Card>

      {kind === "page" && (
        <p className="text-xs text-muted-foreground">
          A published page with the same URL as a built-in loan page (e.g.{" "}
          <code>business-loans</code>) replaces its content. Use “Start from built-in page” in the
          editor to copy existing content.
        </p>
      )}
    </div>
  );
}
