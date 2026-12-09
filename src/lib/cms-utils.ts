import type { CmsFaq } from "@/lib/cms-types";

const ALLOWED_HREF = /^(https?:\/\/|\/|#|mailto:|tel:)/i;
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const SAFE_IMAGE = /^(https?:\/\/|\/)/i;

/** Only allow navigation targets a CMS editor should be able to publish. */
export function safeHref(value: string | null | undefined, fallback = "/contact"): string {
  const href = (value ?? "").trim();
  return href && ALLOWED_HREF.test(href) ? href : fallback;
}

export function safeImageUrl(value: string | null | undefined): string | null {
  const url = (value ?? "").trim();
  return url && SAFE_IMAGE.test(url) ? url : null;
}

export function safeHexColor(value: string | null | undefined, fallback = "#F3F5F8"): string {
  return value && HEX_COLOR.test(value) ? value : fallback;
}

export function cleanFaqs(faqs?: CmsFaq[] | null): CmsFaq[] {
  return (faqs ?? [])
    .map((faq) => ({
      question: (faq?.question ?? "").trim(),
      answer: (faq?.answer ?? "").trim(),
    }))
    .filter((faq) => faq.question && faq.answer);
}

export function faqJsonLd(faqs?: CmsFaq[] | null): object | null {
  const list = cleanFaqs(faqs);
  if (list.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function isDarkColor(hex: string): boolean {
  const color = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  // Relative luminance approximation — good enough for choosing a text tone.
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.52;
}
