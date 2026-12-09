import {
  Bot,
  Building2,
  FileText,
  Handshake,
  Image as ImageIcon,
  Inbox,
  Landmark,
  LayoutDashboard,
  Menu as MenuIcon,
  MessageCircle,
  MessagesSquare,
  Newspaper,
  Search,
  type LucideIcon,
} from "lucide-react";

export type TabId =
  | "overview"
  | "enquiries"
  | "inbox"
  | "knowledge"
  | "whatsapp"
  | "pages"
  | "blog"
  | "menu"
  | "seo"
  | "media"
  | "company"
  | "partners"
  | "lenders";

export type NavItem = {
  id: TabId;
  label: string;
  icon: LucideIcon;
  description: string;
};

export type NavGroup = { label: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Dashboard",
    items: [
      {
        id: "overview",
        label: "Overview",
        icon: LayoutDashboard,
        description: "A live snapshot of enquiries, content and the lender directory.",
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        id: "enquiries",
        label: "Enquiries",
        icon: Inbox,
        description: "Website funding enquiries, with status tracking and CSV export.",
      },
      {
        id: "inbox",
        label: "Funding Inbox",
        icon: MessagesSquare,
        description: "Live website conversations with visitors and the FundingMate AI.",
      },
      {
        id: "knowledge",
        label: "FundingMate AI",
        icon: Bot,
        description: "Teach the assistant approved answers, guides and behaviour.",
      },
      {
        id: "whatsapp",
        label: "WhatsApp Connect",
        icon: MessageCircle,
        description: "Handover flow, knowledge sources and messaging settings.",
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        id: "pages",
        label: "Pages",
        icon: FileText,
        description: "CMS pages that can replace built-in site content.",
      },
      {
        id: "blog",
        label: "Blog",
        icon: Newspaper,
        description: "Funding articles and posts, with their own SEO fields.",
      },
      {
        id: "menu",
        label: "Menu",
        icon: MenuIcon,
        description: "Header dropdown links, columns and display order.",
      },
      {
        id: "seo",
        label: "SEO",
        icon: Search,
        description: "Search titles, meta descriptions and indexing per path.",
      },
      {
        id: "media",
        label: "Media",
        icon: ImageIcon,
        description: "Images in the private CMS media library.",
      },
    ],
  },
  {
    label: "Business",
    items: [
      {
        id: "company",
        label: "Company",
        icon: Building2,
        description: "Legal, contact and company identity used across the site.",
      },
      {
        id: "partners",
        label: "Partners",
        icon: Handshake,
        description: "Partner programme applications submitted from the site.",
      },
      {
        id: "lenders",
        label: "Lenders",
        icon: Landmark,
        description: "Lender directory rows and figures shown on loan pages.",
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function navItem(id: TabId): NavItem {
  return NAV_ITEMS.find((item) => item.id === id) ?? NAV_ITEMS[0]!;
}

export function isTabId(value: string | null): value is TabId {
  return !!value && NAV_ITEMS.some((item) => item.id === value);
}
