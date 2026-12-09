/**
 * Serializable shapes stored in the `cms_pages` JSON columns and returned by
 * the public/admin page APIs. Kept free of React imports so they can be used
 * by server functions, the admin editor and the public renderer alike.
 */

export type CmsHeroConfig = {
  primary_label?: string | null;
  primary_url?: string | null;
  secondary_label?: string | null;
  secondary_url?: string | null;
  highlights?: string[] | null;
};

export type CmsCtaConfig = {
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  button_label?: string | null;
  button_url?: string | null;
};

export type CmsFaq = { question: string; answer: string };

export type CmsSection = {
  eyebrow?: string | null;
  heading?: string | null;
  content?: string | null;
  image_url?: string | null;
  background_color?: string | null;
  image_position?: "left" | "right" | null;
  cta_label?: string | null;
  cta_url?: string | null;
};
