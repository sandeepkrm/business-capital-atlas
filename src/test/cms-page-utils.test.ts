import { describe, expect, it } from "vitest";
import {
  cleanFaqs,
  faqJsonLd,
  isDarkColor,
  safeHexColor,
  safeHref,
  safeImageUrl,
} from "@/lib/cms-utils";

describe("CMS page utilities", () => {
  it("keeps safe navigation targets and rejects script URLs", () => {
    expect(safeHref("/contact")).toBe("/contact");
    expect(safeHref("https://example.com/apply")).toBe("https://example.com/apply");
    expect(safeHref("mailto:hello@example.com")).toBe("mailto:hello@example.com");
    expect(safeHref("javascript:alert(1)")).toBe("/contact");
    expect(safeHref("")).toBe("/contact");
    expect(safeHref(null, "/fallback")).toBe("/fallback");
  });

  it("only accepts local or http(s) images", () => {
    expect(safeImageUrl("/media/hero.jpg")).toBe("/media/hero.jpg");
    expect(safeImageUrl("https://cdn.example.com/hero.jpg")).toBe("https://cdn.example.com/hero.jpg");
    expect(safeImageUrl("data:image/png;base64,abc")).toBeNull();
    expect(safeImageUrl("javascript:alert(1)")).toBeNull();
  });

  it("normalises section background colours", () => {
    expect(safeHexColor("#101D35")).toBe("#101D35");
    expect(safeHexColor("#fff")).toBe("#fff");
    expect(safeHexColor("not-a-colour")).toBe("#F3F5F8");
    expect(safeHexColor(null, "#FFFFFF")).toBe("#FFFFFF");
    expect(isDarkColor("#101D35")).toBe(true);
    expect(isDarkColor("#FFFFFF")).toBe(false);
  });

  it("drops incomplete FAQs and emits FAQPage structured data", () => {
    const faqs = cleanFaqs([
      { question: " Is it free? ", answer: " Yes. " },
      { question: "", answer: "Missing question" },
      { question: "Missing answer", answer: "" },
    ]);
    expect(faqs).toEqual([{ question: "Is it free?", answer: "Yes." }]);

    expect(faqJsonLd([])).toBeNull();
    expect(faqJsonLd(faqs)).toMatchObject({
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is it free?",
          acceptedAnswer: { "@type": "Answer", text: "Yes." },
        },
      ],
    });
  });
});
