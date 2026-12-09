# Dynamic CMS pages

Every row in `cms_pages` can now be composed from a shared set of sections. The
same renderer powers CMS pages, service-page overrides, About/Legal overrides and
blog posts, so older rows keep working with sensible defaults.

## Render order

1. **Hero** — eyebrow, title, intro, hero image, primary/secondary actions and
   highlight points.
2. **Main content** — the existing Markdown `body`, with automatic "On this
   page" links when it contains two or more `##` headings.
3. **Additional sections** — any number of image/text blocks, each with its own
   background colour and left/right image position.
4. **FAQs** — accessible accordion, also emitted as `FAQPage` structured data.
5. **CTA** — full-width closing band with editable eyebrow, heading,
   description and button.

## Database columns

Migration: `backend/database/migrations/2026_12_09_000000_add_page_builder_fields_to_cms_pages.php`.

| Column     | Shape                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| `hero`     | `{ primary_label, primary_url, secondary_label, secondary_url, highlights: string[] }`                                |
| `cta`      | `{ eyebrow, heading, description, button_label, button_url }`                                                         |
| `faqs`     | `[{ question, answer }]`                                                                                              |
| `sections` | `[{ eyebrow, heading, content, image_url, background_color, image_position: "left" \| "right", cta_label, cta_url }]` |

All columns are nullable JSON. Section `content` is Markdown and supports the
same formatting as the main body (`##` headings, `**bold**`, bullet lists,
links and images). `background_color` is a `#rgb` or `#rrggbb` hex value;
invalid values fall back to the section default. Links are restricted to
internal paths, `#` anchors, `http(s)`, `mailto:` and `tel:` targets.

## Editing

`/admin` → Pages/Posts → edit an entry. The **Page sections** group provides:

- hero button labels, links and highlight points
- CTA content
- an add/remove/reorder FAQ repeater
- an add/remove/reorder additional-sections repeater with image upload, colour
  picker/presets, image-position toggle and the same Markdown editor (formatting
  hint, image insertion and preview) used by the main content section

`cms_pages` is still read publicly only when `published` is true; writes still
require a staff role.
