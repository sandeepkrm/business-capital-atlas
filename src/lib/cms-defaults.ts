type DefaultHero = {
  primary_label: string;
  primary_url: string;
  secondary_label: string;
  secondary_url: string;
  highlights: string[];
};

type DefaultCta = {
  eyebrow: string;
  heading: string;
  description: string;
  button_label: string;
  button_url: string;
};

export const DEFAULT_HERO: DefaultHero = {
  primary_label: "Start your enquiry",
  primary_url: "/contact",
  secondary_label: "How it works",
  secondary_url: "/how-it-works",
  highlights: ["Free to enquire", "No obligation", "Soft initial checks"],
};

export const DEFAULT_CTA: DefaultCta = {
  eyebrow: "Next step",
  heading: "Ready to explore your funding route?",
  description:
    "Tell us what your business needs. No obligation, and initial checks won't affect your credit score.",
  button_label: "Start your enquiry",
  button_url: "/contact",
};

export const DEFAULT_SECTION_COLOR = "#F3F5F8";

/** A small, accessible palette so editors do not need to pick hex values. */
export const SECTION_COLOR_PRESETS: { label: string; value: string }[] = [
  { label: "Cloud", value: "#F3F5F8" },
  { label: "White", value: "#FFFFFF" },
  { label: "Navy", value: "#101D35" },
  { label: "Lime tint", value: "#EEF8DA" },
  { label: "Blue tint", value: "#EDF2FE" },
  { label: "Sand", value: "#F8F3E7" },
];
