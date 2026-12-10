import type { NavItem } from "@/lib/cms.functions";

export type FooterNavGroup = { label: string; items: NavItem[] };

/**
 * Builds footer columns from the navigation items explicitly opted in through
 * "Visible in Footer". Items with a Column use that as the column heading;
 * otherwise the top-level Menu name is used. Header visibility is handled
 * separately by `buildMenus`.
 */
export function buildFooterGroups(nav: NavItem[]): FooterNavGroup[] {
  const groups: FooterNavGroup[] = [];
  const seenHrefs = new Set<string>();
  for (const item of [...nav].sort((a, b) => a.sort_order - b.sort_order)) {
    if (!item.visible_in_footer || !item.href) continue;
    if (seenHrefs.has(item.href)) continue;
    seenHrefs.add(item.href);
    const label = item.section?.trim() || item.menu.trim() || "Links";
    let group = groups.find((entry) => entry.label === label);
    if (!group) {
      group = { label, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}
