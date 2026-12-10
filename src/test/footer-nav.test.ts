import { describe, expect, it } from "vitest";
import { buildMenus } from "@/components/SiteShell";
import type { NavItem } from "@/lib/cms.functions";
import { buildFooterGroups } from "@/lib/nav-footer";

const item = (overrides: Partial<NavItem>): NavItem => ({
  id: overrides.href ?? "/x",
  menu: "Resources",
  section: null,
  label: "Item",
  href: "/x",
  sort_order: 1,
  visible_in_footer: true,
  ...overrides,
});

describe("Footer navigation", () => {
  it("includes only items enabled for the footer", () => {
    const missingFlag = item({ label: "Missing flag", href: "/missing" });
    delete missingFlag.visible_in_footer;

    const groups = buildFooterGroups([
      item({ label: "Included", href: "/included", visible_in_footer: true }),
      item({ label: "Excluded", href: "/excluded", visible_in_footer: false }),
      missingFlag,
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.items.map((entry) => entry.label)).toEqual(["Included"]);
  });

  it("groups by Column first and Menu second", () => {
    const groups = buildFooterGroups([
      item({
        label: "Business loans",
        href: "/business-loans",
        menu: "Loans",
        section: "Business loans",
        sort_order: 1,
      }),
      item({
        label: "Asset finance",
        href: "/asset-finance",
        menu: "Loans",
        section: "Asset & property",
        sort_order: 2,
      }),
      item({ label: "Blog", href: "/blog", menu: "Resources", section: null, sort_order: 3 }),
    ]);

    expect(groups.map((group) => group.label)).toEqual([
      "Business loans",
      "Asset & property",
      "Resources",
    ]);
    expect(groups[1]?.items[0]?.label).toBe("Asset finance");
    expect(groups[2]?.items[0]?.label).toBe("Blog");
  });

  it("keeps footer-only items out of the header without hiding them from the footer", () => {
    const nav = [
      item({
        label: "Header link",
        href: "/header",
        menu: "Company",
        visible: true,
        visible_in_footer: false,
        sort_order: 1,
      }),
      item({
        label: "Footer only",
        href: "/footer-only",
        menu: "Company",
        visible: false,
        visible_in_footer: true,
        sort_order: 2,
      }),
    ];

    const headerItems = buildMenus(nav).flatMap((menu) => menu.items ?? []);
    expect(headerItems.map((entry) => entry.label)).toEqual(["Header link"]);

    const footerItems = buildFooterGroups(nav).flatMap((group) => group.items);
    expect(footerItems.map((entry) => entry.label)).toEqual(["Footer only"]);
  });

  it("sorts items and omits duplicate or empty links", () => {
    const groups = buildFooterGroups([
      item({ label: "Second", href: "/second", sort_order: 2 }),
      item({ label: "First", href: "/first", sort_order: 1 }),
      item({ label: "Duplicate", href: "/first", sort_order: 3 }),
      item({ label: "No link", href: "", sort_order: 4 }),
    ]);

    expect(groups[0]?.items.map((entry) => entry.label)).toEqual(["First", "Second"]);
  });
});
