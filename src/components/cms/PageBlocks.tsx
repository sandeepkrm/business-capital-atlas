import ReactMarkdown from "react-markdown";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check, Plus, Sparkles } from "lucide-react";
import { Breadcrumbs, RiskNotice, type Crumb } from "@/components/SiteShell";
import type { CmsCtaConfig, CmsFaq, CmsHeroConfig, CmsSection } from "@/lib/cms-types";
import { DEFAULT_CTA, DEFAULT_HERO } from "@/lib/cms-defaults";
import { cleanFaqs, isDarkColor, safeHexColor, safeHref, safeImageUrl } from "@/lib/cms-utils";

/* -------------------------------------------------------------------------- */
/*  Shared CMS page types                                                     */
/* -------------------------------------------------------------------------- */

export type CmsPageRow = {
  slug: string;
  title: string;
  eyebrow: string | null;
  excerpt: string | null;
  body: string;
  hero_image_url: string | null;
  category: string | null;
  author: string | null;
  published_at: string | null;
  updated_at: string;
  hero?: CmsHeroConfig | null;
  cta?: CmsCtaConfig | null;
  faqs?: CmsFaq[] | null;
  sections?: CmsSection[] | null;
};

function CmsLink({
  href,
  className,
  children,
}: {
  href: string | null | undefined;
  className?: string;
  children: React.ReactNode;
}) {
  const target = safeHref(href);
  if (target.startsWith("/") && !target.startsWith("//")) {
    return (
      <Link to={target as never} className={className}>
        {children}
      </Link>
    );
  }
  const opensNewTab = /^https?:\/\//i.test(target);
  return (
    <a
      href={target}
      className={className}
      target={opensNewTab ? "_blank" : undefined}
      rel={opensNewTab ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

/* -------------------------------------------------------------------------- */
/*  Markdown                                                                  */
/* -------------------------------------------------------------------------- */

function nodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (typeof node === "object" && "props" in node) {
    const element = node as { props?: { children?: React.ReactNode } };
    return nodeText(element.props?.children);
  }
  return "";
}

function headingId(value: React.ReactNode): string {
  return (
    nodeText(value)
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "section"
  );
}

export function Markdown({
  children,
  tone = "light",
}: {
  children: string;
  tone?: "light" | "dark";
}) {
  return (
    <div className="prose-cms" data-tone={tone}>
      <ReactMarkdown
        components={{
          h2: ({ children: heading }) => (
            <h2 id={headingId(heading)} className="scroll-mt-28">
              {heading}
            </h2>
          ),
          h3: ({ children: heading }) => (
            <h3 id={headingId(heading)} className="scroll-mt-28">
              {heading}
            </h3>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero                                                                      */
/* -------------------------------------------------------------------------- */

function HeroHighlight({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-accent/15 text-accent">
        <Check className="h-3 w-3" aria-hidden="true" />
      </span>
      {label}
    </li>
  );
}

export function CmsHero({ page, crumbs }: { page: CmsPageRow; crumbs: Crumb[] }) {
  const hero = page.hero ?? {};
  const image = safeImageUrl(page.hero_image_url);
  const eyebrow = page.eyebrow;
  const highlights = [...(hero.highlights ?? DEFAULT_HERO.highlights)]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value))
    .slice(0, 8);
  const primaryLabel = hero.primary_label?.trim() || DEFAULT_HERO.primary_label;
  const secondaryLabel = hero.secondary_label?.trim() || DEFAULT_HERO.secondary_label;
  const date = page.published_at
    ? new Date(page.published_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  const meta = [page.author, date].filter(Boolean).join(" · ");

  return (
    <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 right-[-12%] h-[34rem] w-[34rem] rounded-full bg-signal/45 blur-3xl" />
        <div className="absolute bottom-[-14rem] left-[-10%] h-[28rem] w-[28rem] rounded-full bg-accent/25 blur-3xl" />
        <div className="cms-hero-grid absolute inset-0 opacity-70" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="container-x relative py-14 md:py-20 lg:py-24">
        <Breadcrumbs items={crumbs} />

        <div
          className={
            image ? "mt-8 grid items-center gap-12 lg:grid-cols-[1.12fr_0.88fr]" : "mt-8 max-w-4xl"
          }
        >
          <div className="animate-reveal">
            {eyebrow && (
              <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {eyebrow}
              </p>
            )}
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.04] md:text-5xl lg:text-6xl">
              {page.title}
            </h1>
            {page.excerpt && (
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75">{page.excerpt}</p>
            )}
            {highlights.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
                {highlights.map((highlight, index) => (
                  <HeroHighlight key={`${highlight}-${index}`} label={highlight} />
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <CmsLink href={hero.primary_url} className="btn-primary">
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </CmsLink>
              {secondaryLabel && (
                <CmsLink
                  href={hero.secondary_url}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white/90 transition hover:border-white/40 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  {secondaryLabel}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </CmsLink>
              )}
            </div>
            {meta && <p className="mt-7 text-sm text-white/60">{meta}</p>}
          </div>

          {image && (
            <figure className="animate-reveal relative mx-auto w-full max-w-xl lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-accent/35 via-signal/25 to-transparent blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/5 p-2 shadow-2xl">
                <img
                  src={image}
                  alt={page.title}
                  className="aspect-[4/3] w-full rounded-[1.35rem] object-cover"
                />
              </div>
              {highlights[0] && (
                <figcaption className="absolute -bottom-5 left-4 hidden items-center gap-3 rounded-2xl border border-white/15 bg-ink/90 px-4 py-3 shadow-xl backdrop-blur sm:flex">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-foreground">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
                      Included
                    </span>
                    <span className="block text-sm font-semibold">{highlights[0]}</span>
                  </span>
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main content                                                              */
/* -------------------------------------------------------------------------- */

function extractHeadings(body: string): { text: string; id: string }[] {
  return [...body.matchAll(/^##\s+(.+)$/gm)]
    .map((match) => {
      const text = match[1]?.replace(/[*_`#[\]]/g, "").trim() ?? "";
      return { text, id: headingId(text) };
    })
    .filter((heading) => heading.text.length > 0);
}

export function CmsContent({
  page,
  showRisk,
}: {
  page: CmsPageRow;
  showRisk?: boolean | undefined;
}) {
  const body = (page.body ?? "").trim();
  if (!body) return null;
  const headings = extractHeadings(body);

  return (
    <section className="relative">
      <div className="container-x py-12 md:py-16">
        <div
          className={
            headings.length >= 2
              ? "grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]"
              : "mx-auto max-w-4xl"
          }
        >
          <article className="rounded-[1.75rem] border bg-card p-6 shadow-sm md:p-10">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-accent" />
              <p className="eyebrow">In detail</p>
            </div>
            <div className="mt-6">
              <Markdown>{body}</Markdown>
            </div>
            {showRisk && (
              <div className="mt-10">
                <RiskNotice />
              </div>
            )}
          </article>

          {headings.length >= 2 && (
            <aside className="hidden lg:block">
              <div className="sticky top-28 rounded-2xl border bg-card p-5 shadow-sm">
                <p className="eyebrow">On this page</p>
                <nav aria-label="On this page" className="mt-4 space-y-1">
                  {headings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className="block rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                    >
                      {heading.text}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Additional content sections                                               */
/* -------------------------------------------------------------------------- */

export function CmsExtraSections({ sections }: { sections?: CmsSection[] | null | undefined }) {
  const list = (sections ?? []).filter(
    (section) =>
      section && (section.heading?.trim() || section.content?.trim() || section.image_url?.trim()),
  );
  if (list.length === 0) return null;

  return (
    <>
      {list.map((section, index) => {
        const background = safeHexColor(
          section.background_color,
          index % 2 === 0 ? "#FFFFFF" : "#F3F5F8",
        );
        const dark = isDarkColor(background);
        const image = safeImageUrl(section.image_url);
        const imageRight =
          (section.image_position ?? (index % 2 === 0 ? "right" : "left")) === "right";
        const ctaLabel = section.cta_label?.trim();
        const key = `${section.heading ?? "section"}-${index}`;

        return (
          <section
            key={key}
            style={{ backgroundColor: background }}
            className={dark ? "text-white" : "text-foreground"}
          >
            <div className="container-x py-14 md:py-20">
              <div
                className={
                  image ? "grid items-center gap-10 lg:grid-cols-2 lg:gap-16" : "mx-auto max-w-3xl"
                }
              >
                <div className={image && !imageRight ? "lg:order-2" : ""}>
                  {section.eyebrow && (
                    <p className={dark ? "eyebrow !text-accent" : "eyebrow"}>{section.eyebrow}</p>
                  )}
                  {section.heading && (
                    <h2 className="mt-3 text-3xl font-semibold leading-tight md:text-4xl">
                      {section.heading}
                    </h2>
                  )}
                  {section.content && (
                    <div className="mt-5">
                      <Markdown tone={dark ? "dark" : "light"}>{section.content}</Markdown>
                    </div>
                  )}
                  {ctaLabel && (
                    <div className="mt-7">
                      <CmsLink
                        href={section.cta_url}
                        className={
                          dark
                            ? "inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-foreground transition hover:-translate-y-0.5"
                            : "inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-ink-foreground transition hover:-translate-y-0.5"
                        }
                      >
                        {ctaLabel}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </CmsLink>
                    </div>
                  )}
                </div>

                {image && (
                  <div className={imageRight ? "" : "lg:order-1"}>
                    <div className="relative">
                      <div
                        aria-hidden="true"
                        className={
                          dark
                            ? "absolute -inset-2 rounded-[2rem] bg-white/5"
                            : "absolute -inset-2 rounded-[2rem] bg-signal/5"
                        }
                      />
                      <img
                        src={image}
                        alt={section.heading?.trim() || "Content section illustration"}
                        loading="lazy"
                        className="relative aspect-[4/3] w-full rounded-[1.75rem] object-cover shadow-xl"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  FAQ                                                                       */
/* -------------------------------------------------------------------------- */

export function CmsFaqBlock({ faqs }: { faqs?: CmsFaq[] | null | undefined }) {
  const list = cleanFaqs(faqs);
  if (list.length === 0) return null;

  return (
    <section className="border-y bg-secondary/60">
      <div className="container-x py-14 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">FAQs</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight md:text-4xl">
              Frequently asked questions
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Clear answers to the questions business owners ask most.
            </p>
            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-semibold transition hover:border-signal hover:text-signal"
            >
              Still have questions? Talk to us
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-3">
            {list.map((faq, index) => (
              <details
                key={`${faq.question}-${index}`}
                className="group rounded-2xl border bg-card p-5 transition open:shadow-md md:p-6"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="text-base leading-snug">{faq.question}</span>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-foreground transition group-open:rotate-45">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </summary>
                <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  CTA                                                                       */
/* -------------------------------------------------------------------------- */

export function CmsCtaBlock({ cta }: { cta?: CmsCtaConfig | null | undefined }) {
  const config = { ...DEFAULT_CTA, ...(cta ?? {}) };
  const heading = config.heading?.trim() || DEFAULT_CTA.heading;
  const description = config.description?.trim() || DEFAULT_CTA.description;
  const buttonLabel = config.button_label?.trim() || DEFAULT_CTA.button_label;

  return (
    <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 top-[-14rem] h-[30rem] w-[30rem] rounded-full bg-signal/40 blur-3xl" />
        <div className="absolute -bottom-40 left-[-8rem] h-[26rem] w-[26rem] rounded-full bg-accent/20 blur-3xl" />
        <div className="cms-hero-grid absolute inset-0 opacity-50" />
      </div>
      <div className="container-x relative py-16 md:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_auto] lg:gap-12">
          <div>
            {config.eyebrow && <p className="eyebrow !text-accent">{config.eyebrow}</p>}
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight md:text-4xl">
              {heading}
            </h2>
            {description && (
              <p className="mt-4 max-w-xl leading-relaxed text-white/70">{description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <CmsLink href={config.button_url} className="btn-primary !px-6 !py-3.5 text-base">
              {buttonLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </CmsLink>
          </div>
        </div>
      </div>
    </section>
  );
}
