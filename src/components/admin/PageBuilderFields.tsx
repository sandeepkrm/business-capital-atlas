import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Palette, Plus, Trash2 } from "lucide-react";
import { Field, inputCls } from "./ui";
import { MarkdownEditor } from "./MarkdownEditor";
import { uploadMedia } from "@/integrations/api/media.api";
import type { CmsCtaConfig, CmsFaq, CmsHeroConfig, CmsSection } from "@/lib/cms-types";
import {
  DEFAULT_CTA,
  DEFAULT_HERO,
  DEFAULT_SECTION_COLOR,
  SECTION_COLOR_PRESETS,
} from "@/lib/cms-defaults";
import { safeHexColor } from "@/lib/cms-utils";

const input = inputCls;

function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <h4 className="font-display text-sm font-semibold">{title}</h4>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item === undefined) return items;
  next.splice(to, 0, item);
  return next;
}

function ReorderButtons({
  index,
  total,
  onMove,
  label,
}: {
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
  label: string;
}) {
  const button =
    "grid h-7 w-7 place-items-center rounded-lg border bg-background text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onMove(index, index - 1)}
        disabled={index === 0}
        aria-label={`Move ${label} up`}
        className={button}
      >
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onMove(index, index + 1)}
        disabled={index === total - 1}
        aria-label={`Move ${label} down`}
        className={button}
      >
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero actions + highlights                                                 */
/* -------------------------------------------------------------------------- */

export function HeroActionsEditor({
  value,
  onChange,
}: {
  value: CmsHeroConfig;
  onChange: (next: CmsHeroConfig) => void;
}) {
  const highlights = value.highlights ?? [];
  const patch = (next: Partial<CmsHeroConfig>) => onChange({ ...value, ...next });

  return (
    <Panel
      title="Hero section"
      hint="The title, intro and hero image use the fields above. Add the calls to action and trust points shown in the hero."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Primary button label">
          <input
            className={input}
            value={value.primary_label ?? ""}
            placeholder={DEFAULT_HERO.primary_label}
            onChange={(e) => patch({ primary_label: e.target.value })}
          />
        </Field>
        <Field label="Primary button link">
          <input
            className={input}
            value={value.primary_url ?? ""}
            placeholder={DEFAULT_HERO.primary_url}
            onChange={(e) => patch({ primary_url: e.target.value })}
          />
        </Field>
        <Field label="Secondary button label">
          <input
            className={input}
            value={value.secondary_label ?? ""}
            placeholder={DEFAULT_HERO.secondary_label}
            onChange={(e) => patch({ secondary_label: e.target.value })}
          />
        </Field>
        <Field label="Secondary button link">
          <input
            className={input}
            value={value.secondary_url ?? ""}
            placeholder={DEFAULT_HERO.secondary_url}
            onChange={(e) => patch({ secondary_url: e.target.value })}
          />
        </Field>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">Highlight points</span>
          <button
            type="button"
            onClick={() => patch({ highlights: [...highlights, ""] })}
            disabled={highlights.length >= 8}
            className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-semibold hover:bg-secondary disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add point
          </button>
        </div>
        {highlights.length === 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            No points added — the hero will not show highlight points.
          </p>
        )}
        <div className="mt-2 space-y-2">
          {highlights.map((highlight, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                className={input}
                value={highlight}
                placeholder="e.g. No obligation"
                aria-label={`Highlight point ${index + 1}`}
                onChange={(e) => {
                  const next = [...highlights];
                  next[index] = e.target.value;
                  patch({ highlights: next });
                }}
              />
              <button
                type="button"
                onClick={() => patch({ highlights: highlights.filter((_, i) => i !== index) })}
                aria-label={`Remove highlight point ${index + 1}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-destructive hover:bg-secondary"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*  CTA band                                                                  */
/* -------------------------------------------------------------------------- */

export function CtaEditor({
  value,
  onChange,
}: {
  value: CmsCtaConfig;
  onChange: (next: CmsCtaConfig) => void;
}) {
  const patch = (next: Partial<CmsCtaConfig>) => onChange({ ...value, ...next });

  return (
    <Panel
      title="Full-width CTA"
      hint="The closing call to action. Leave the heading, description or button label blank to use the site default."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Eyebrow label">
          <input
            className={input}
            value={value.eyebrow ?? ""}
            placeholder={DEFAULT_CTA.eyebrow}
            onChange={(e) => patch({ eyebrow: e.target.value })}
          />
        </Field>
        <Field label="Button label">
          <input
            className={input}
            value={value.button_label ?? ""}
            placeholder={DEFAULT_CTA.button_label}
            onChange={(e) => patch({ button_label: e.target.value })}
          />
        </Field>
        <Field label="Heading" className="md:col-span-2">
          <input
            className={input}
            value={value.heading ?? ""}
            placeholder={DEFAULT_CTA.heading}
            onChange={(e) => patch({ heading: e.target.value })}
          />
        </Field>
        <Field label="Description" className="md:col-span-2">
          <textarea
            rows={2}
            className={input}
            value={value.description ?? ""}
            placeholder={DEFAULT_CTA.description}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </Field>
        <Field label="Button link" className="md:col-span-2">
          <input
            className={input}
            value={value.button_url ?? ""}
            placeholder={DEFAULT_CTA.button_url}
            onChange={(e) => patch({ button_url: e.target.value })}
          />
        </Field>
      </div>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*  FAQs                                                                      */
/* -------------------------------------------------------------------------- */

export function FaqEditor({
  value,
  onChange,
}: {
  value: CmsFaq[];
  onChange: (next: CmsFaq[]) => void;
}) {
  const add = () => onChange([...value, { question: "", answer: "" }]);
  const patch = (index: number, next: Partial<CmsFaq>) => {
    const rows = [...value];
    rows[index] = { ...(rows[index] ?? { question: "", answer: "" }), ...next };
    onChange(rows);
  };

  return (
    <Panel
      title="FAQs"
      hint="Added to the FAQ accordion on the public page. Empty questions or answers are ignored."
    >
      {value.length === 0 && (
        <p className="rounded-xl border border-dashed bg-background px-4 py-6 text-center text-sm text-muted-foreground">
          No FAQs yet. Add the first question below.
        </p>
      )}
      <div className="space-y-3">
        {value.map((faq, index) => (
          <div key={index} className="rounded-xl border bg-background p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                FAQ {index + 1}
              </span>
              <div className="flex items-center gap-1">
                <ReorderButtons
                  index={index}
                  total={value.length}
                  onMove={(from, to) => onChange(moveItem(value, from, to))}
                  label={`FAQ ${index + 1}`}
                />
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                  aria-label={`Remove FAQ ${index + 1}`}
                  className="grid h-7 w-7 place-items-center rounded-lg border text-destructive hover:bg-secondary"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-3">
              <Field label="Question">
                <input
                  className={input}
                  value={faq.question}
                  placeholder="How much can I borrow?"
                  onChange={(e) => patch(index, { question: e.target.value })}
                />
              </Field>
              <Field label="Answer">
                <textarea
                  rows={3}
                  className={input}
                  value={faq.answer}
                  placeholder="Explain the answer in plain English."
                  onChange={(e) => patch(index, { answer: e.target.value })}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={add}
        disabled={value.length >= 50}
        className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-sm font-semibold hover:bg-secondary disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Add FAQ
      </button>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*  Additional content sections                                               */
/* -------------------------------------------------------------------------- */

export function SectionsEditor({
  value,
  onChange,
  onError,
}: {
  value: CmsSection[];
  onChange: (next: CmsSection[]) => void;
  onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState<number | null>(null);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

  const patch = (index: number, next: Partial<CmsSection>) => {
    const rows = [...value];
    rows[index] = { ...(rows[index] ?? {}), ...next };
    onChange(rows);
  };

  const addSection = () =>
    onChange([
      ...value,
      {
        heading: "",
        content: "",
        image_url: "",
        background_color: DEFAULT_SECTION_COLOR,
        image_position: value.length % 2 === 0 ? "right" : "left",
      },
    ]);

  async function onImage(index: number, file: File | undefined) {
    if (!file) return;
    setUploading(index);
    try {
      const url = await uploadMedia(file);
      patch(index, { image_url: url });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploading(null);
    }
  }

  return (
    <Panel
      title="Additional content sections"
      hint="Add image and text blocks between the main content and the FAQs. Reorder them with the arrows."
    >
      {value.length === 0 && (
        <p className="rounded-xl border border-dashed bg-background px-4 py-6 text-center text-sm text-muted-foreground">
          No additional sections yet. Add one to build a longer, richer page.
        </p>
      )}

      <div className="space-y-4">
        {value.map((section, index) => {
          const color = safeHexColor(section.background_color, DEFAULT_SECTION_COLOR);
          return (
            <div key={index} className="rounded-2xl border bg-background p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Section {index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <ReorderButtons
                    index={index}
                    total={value.length}
                    onMove={(from, to) => onChange(moveItem(value, from, to))}
                    label={`section ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((_, i) => i !== index))}
                    aria-label={`Remove section ${index + 1}`}
                    className="grid h-7 w-7 place-items-center rounded-lg border text-destructive hover:bg-secondary"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_16rem]">
                <div className="grid gap-3">
                  <Field label="Eyebrow label">
                    <input
                      className={input}
                      value={section.eyebrow ?? ""}
                      placeholder="Optional label"
                      onChange={(e) => patch(index, { eyebrow: e.target.value })}
                    />
                  </Field>
                  <Field label="Heading">
                    <input
                      className={input}
                      value={section.heading ?? ""}
                      placeholder="What this section is about"
                      onChange={(e) => patch(index, { heading: e.target.value })}
                    />
                  </Field>
                  <MarkdownEditor
                    label="Content"
                    rows={10}
                    value={section.content ?? ""}
                    placeholder="Write the section copy using Markdown. Leave a blank line between paragraphs."
                    onChange={(content) => patch(index, { content })}
                    onError={onError}
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="mb-1 block text-sm font-medium">Image</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {section.image_url ? (
                        <img
                          src={section.image_url}
                          alt=""
                          className="h-16 w-24 rounded-lg border object-cover"
                        />
                      ) : (
                        <div className="grid h-16 w-24 place-items-center rounded-lg border border-dashed text-muted-foreground">
                          <ImagePlus className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileRefs.current[index]?.click()}
                        disabled={uploading === index}
                        className="rounded-full border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-secondary disabled:opacity-60"
                      >
                        {uploading === index
                          ? "Uploading…"
                          : section.image_url
                            ? "Replace"
                            : "Upload"}
                      </button>
                      {section.image_url && (
                        <button
                          type="button"
                          onClick={() => patch(index, { image_url: "" })}
                          className="text-xs text-muted-foreground hover:text-destructive"
                        >
                          Remove
                        </button>
                      )}
                      <input
                        ref={(element) => {
                          fileRefs.current[index] = element;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          void onImage(index, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                      <Palette className="h-3.5 w-3.5" aria-hidden="true" /> Background
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={color}
                        aria-label={`Section ${index + 1} background colour`}
                        onChange={(e) => patch(index, { background_color: e.target.value })}
                        className="h-9 w-12 cursor-pointer rounded-lg border bg-background p-1"
                      />
                      <input
                        className={input}
                        value={section.background_color ?? ""}
                        placeholder={DEFAULT_SECTION_COLOR}
                        aria-label={`Section ${index + 1} background hex value`}
                        onChange={(e) => patch(index, { background_color: e.target.value })}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {SECTION_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          title={preset.label}
                          aria-label={`Use ${preset.label} background`}
                          onClick={() => patch(index, { background_color: preset.value })}
                          className={`h-6 w-6 rounded-full border-2 ${
                            color.toLowerCase() === preset.value.toLowerCase()
                              ? "border-signal"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: preset.value }}
                        />
                      ))}
                    </div>
                  </div>

                  <fieldset>
                    <legend className="mb-1 text-sm font-medium">Image position</legend>
                    <div className="grid grid-cols-2 gap-1 rounded-lg border bg-card p-1">
                      {(["left", "right"] as const).map((position) => (
                        <button
                          key={position}
                          type="button"
                          onClick={() => patch(index, { image_position: position })}
                          aria-pressed={(section.image_position ?? "right") === position}
                          className={`rounded-md px-2 py-1.5 text-xs font-semibold capitalize transition ${
                            (section.image_position ?? "right") === position
                              ? "bg-ink text-ink-foreground"
                              : "hover:bg-secondary"
                          }`}
                        >
                          {position}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
              </div>

              <div className="mt-3 grid gap-3 border-t pt-3 md:grid-cols-2">
                <Field label="Optional button label">
                  <span className="relative block">
                    <Link2
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      className={`${input} pl-9`}
                      value={section.cta_label ?? ""}
                      placeholder="Learn more"
                      onChange={(e) => patch(index, { cta_label: e.target.value })}
                    />
                  </span>
                </Field>
                <Field label="Optional button link">
                  <input
                    className={input}
                    value={section.cta_url ?? ""}
                    placeholder="/contact"
                    onChange={(e) => patch(index, { cta_url: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addSection}
        disabled={value.length >= 24}
        className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-sm font-semibold hover:bg-secondary disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Add section
      </button>
    </Panel>
  );
}
