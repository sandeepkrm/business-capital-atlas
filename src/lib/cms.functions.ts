import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { cmsApi } from "@/integrations/api/cms.api";
import type { CmsCtaConfig, CmsFaq, CmsHeroConfig, CmsSection } from "@/lib/cms-types";

export type NavItem = {
  id: string;
  menu: string;
  section: string | null;
  label: string;
  href: string;
  sort_order: number;
  visible?: boolean;
  visible_in_footer?: boolean;
};
export type SeoOverride = {
  path: string;
  title: string | null;
  description: string | null;
  og_image_url: string | null;
  noindex: boolean;
};
export type SiteSettings = {
  company_name: string | null;
  trading_name: string | null;
  company_number: string | null;
  registered_address: string | null;
  fca_status: string | null;
  fca_number: string | null;
  principal_firm: string | null;
  phone: string | null;
  email: string | null;
  social: Record<string, string>;
  company_history: string | null;
  company_services: string | null;
};
export type CmsPage = {
  id: string;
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
  published_at: string | null;
  updated_at: string;
  hero?: CmsHeroConfig | null;
  cta?: CmsCtaConfig | null;
  faqs?: CmsFaq[] | null;
  sections?: CmsSection[] | null;
};
export type CmsPost = Pick<
  CmsPage,
  "slug" | "title" | "excerpt" | "category" | "hero_image_url" | "published_at" | "author"
>;

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  return await cmsApi.site<{ nav: NavItem[]; seo: SeoOverride[]; settings: SiteSettings | null }>();
});

export const getCmsPage = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z.object({ kind: z.enum(["page", "post"]), slug: z.string().max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { data: row } = await cmsApi.page<CmsPage>(data.kind, data.slug);
    return row ?? null;
  });

export const listPosts = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await cmsApi.posts<CmsPost>();
  return data;
});

export const listPublishedSlugs = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await cmsApi.slugs<{ kind: string; slug: string }>();
  return data;
});

export type Lender = {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  products: string[];
  rate_from: string | null;
  min_amount: string | null;
  max_amount: string | null;
  term: string | null;
  speed: string | null;
  apply_url: string | null;
  featured: boolean;
  source_url: string | null;
  checked_at: string | null;
  relationship: string;
};

export const listLenders = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z.object({ product: z.string().max(100).optional() }).parse(d ?? {}),
  )
  .handler(async ({ data }) => {
    const { data: rows } = await cmsApi.lenders<Lender>(data.product);
    return rows;
  });
