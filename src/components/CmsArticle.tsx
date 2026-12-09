import { Page, type Crumb } from "@/components/SiteShell";
import {
  CmsContent,
  CmsCtaBlock,
  CmsExtraSections,
  CmsFaqBlock,
  CmsHero,
  Markdown,
  type CmsPageRow,
} from "@/components/cms/PageBlocks";

export { Markdown };
export type { CmsPageRow };

/**
 * Renders a CMS-managed page or blog post. Every section is optional:
 * - hero actions/highlights come from `hero`
 * - the main body is the existing Markdown `body`
 * - extra image/text sections come from `sections`
 * - FAQs come from `faqs`
 * - the closing CTA comes from `cta`
 *
 * Older pages with none of the new columns still render a complete hero,
 * content and default CTA.
 */
export function CmsArticle({
  page,
  crumbs,
  showRisk,
  children,
}: {
  page: CmsPageRow;
  crumbs: Crumb[];
  showRisk?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Page>
      <CmsHero page={page} crumbs={crumbs} />
      <CmsContent page={page} showRisk={showRisk} />
      {children}
      <CmsExtraSections sections={page.sections} />
      <CmsFaqBlock faqs={page.faqs} />
      <CmsCtaBlock cta={page.cta} />
    </Page>
  );
}
