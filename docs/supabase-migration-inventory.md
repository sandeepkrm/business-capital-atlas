# Supabase to Laravel migration inventory

Audit baseline: 7 December 2026. This repository-wide inventory was prepared before migration edits. The existing Supabase SQL migrations are the schema source of truth; `drizzle/schema.ts` is intentionally blank. No Supabase project/data was altered.

Current implementation status: Laravel 12/Sanctum has been scaffolded; the schema, API, public SSR readers, forms, admin panels, media, chat persistence/AI and advisor integrations have been ported. TanStack Start remains the frontend/SSR application. Historical PostgreSQL SQL migrations are retained as a schema/seed audit reference; the Drizzle config and Supabase runtime config are removed. Production data cutover is not complete because no live data or private media export is present in this repository.

## Database source and exact schema

| Source | Current contents | Migration treatment |
|---|---|---|
| `drizzle/migrations/0000_cms_leads_roles.sql` | `user_roles` (`admin`,`editor`), `enquiries`, `partner_applications`, `cms_pages`, `nav_items`, `seo_overrides`; initial functions, first-admin trigger and RLS | Create MySQL tables and model-level authorization. Do not reproduce first-admin trigger; staff role assignment remains manual. |
| `drizzle/migrations/0001_remove_first_admin_trigger.sql` | Removes first-admin trigger; narrows role helper grants; separates anonymous published-page policy | Preserve final behavior: no signup role assignment; public page reads limited to published. |
| `drizzle/migrations/0002_split_cms_read_policy.sql` | CMS media policies for private `cms-media` bucket; seeds one blog article and navigation entries | Store private media using Laravel Storage and authorized upload/list/delete routes; keep `/media/*` delivery. |
| `drizzle/migrations/0003_create_lenders.sql` | `lenders`, including Postgres `text[]` products; public-visible and staff write policies | MySQL JSON for `products`; public only sees visible lenders; staff may manage. |
| `drizzle/migrations/0004_settings_chat_realtime.sql` | `site_settings` (including JSON `social`), `chatbot_knowledge`, `chat_conversations`, `chat_messages`; realtime publication | JSON for social; preserve chat relations and indexes. Actual realtime use is in Inbox and Leads panels. |
| `drizzle/migrations/0005_directory_sources_and_chat_flow.sql` | lender provenance fields; company history/services; `whatsapp_flow_settings` (including Postgres `text[]` knowledge kinds) | Add fields and MySQL JSON for `knowledge_kinds`; preserve staff-controlled AI/handover config. |
| `drizzle/schema.ts` | Intentionally empty | Not a schema source. |
| `drizzle/migrations/meta/*`, `_journal.json` | Drizzle migration metadata/snapshots | Historical evidence only; preserve through migration and do not treat generated snapshots as authoritative over SQL. |
| `supabase/config.toml` (removed) | Supabase local project configuration | Removed after runtime migration. |

Final application table inventory: `users` (Supabase Auth replacement; Laravel credentials), `personal_access_tokens` (Sanctum), `user_roles`, `enquiries`, `partner_applications`, `cms_pages`, `nav_items`, `seo_overrides`, `lenders`, `site_settings`, `chatbot_knowledge`, `chat_conversations`, `chat_messages`, `whatsapp_flow_settings`, and Laravel `sessions` if cookie/session auth is used. Laravel framework tables are infrastructure, not Supabase application entities.

Schema decisions requiring confirmation before final production cutover: the historical role FK targeted `auth.users`; Laravel `users` will replace it. Postgres arrays map to JSON. Native UUIDs remain UUID strings (MySQL `CHAR(36)`/UUID support depending on server version). Do not invent data columns. Preserve the singular-row `id=1` checks and defaults for `site_settings` and `whatsapp_flow_settings`.

## Supabase dependency inventory by file

### Runtime integration and configuration

| File | Dependency / behavior | Planned replacement |
|---|---|---|
| `src/integrations/supabase/client.ts` (removed) | Browser Supabase client, auth/session persistence, direct table/storage calls | Replaced by `src/integrations/api/*` and Laravel Sanctum. |
| `src/integrations/supabase/client.server.ts` (removed) | Service-role client bypassing RLS | Removed; privileged DB access stays in Laravel only. |
| `src/integrations/supabase/auth-attacher.ts` (removed) | Attaches Supabase session to TanStack Server Functions | Replaced with Sanctum session auth; TanStack CSRF remains. |
| `src/integrations/supabase/auth-middleware.ts` (removed) | Verifies Supabase auth claims in middleware | Laravel Sanctum protects admin endpoints. |
| `src/integrations/supabase/previewAuthStorage.ts` (removed) | Supabase auth storage adapter for preview | Removed with Supabase auth. |
| `src/integrations/supabase/cron-auth.ts` (removed) | Unused cron bearer helper | Removed after confirming no call sites. |
| `src/integrations/supabase/types.ts` (removed) | Generated Supabase database types | Replaced by frontend API response types. |
| `src/lib/public-db.server.ts` (removed) | Public Supabase database client for SSR | Replaced by Laravel public APIs. |
| `src/start.ts` | Formerly registered Supabase auth middleware and TanStack CSRF | Supabase auth attachment removed; CSRF middleware remains. |
| `.env` | Local Supabase environment configuration | Supabase vars removed; local Laravel API URL configured. |
| `drizzle.config.ts` (removed) | Postgres migration URL and PostgreSQL dialect | Removed after translating schema to Laravel MySQL. |
| `package.json` | Supabase JS, Drizzle/Postgres toolchain | Supabase JS, Drizzle, Postgres, and unused AI SDK dependencies removed. |

### SSR/public reads and public forms

| File | Supabase behavior | Replacement surface |
|---|---|---|
| `src/lib/cms.functions.ts` | SSR reads navigation, SEO, company identity, published CMS posts/pages, visible lenders | Versioned public Laravel APIs; preserve server-side route loading and filtering. |
| `src/lib/leads.functions.ts` | Zod-validated server-side enquiry/partner inserts through service role | Keep Zod validation and TanStack Server Functions; post validated payload to Laravel. |
| `src/routes/$slug.tsx`, `src/routes/blog.$slug.tsx`, `src/routes/blog.index.tsx`, `src/routes/guides.$slug.tsx`, `src/routes/guides.index.tsx` | Dynamic public CMS page/post content via CMS server functions | Same routes and SSR loaders against Laravel public API. |
| `src/routes/sitemap[.]xml.tsx` | Reads published CMS slugs directly from Supabase | Laravel public published-slugs API in route loader. |
| `src/routes/api/chat.ts` (removed) | Service-role chat database operations, flow/knowledge reads, writes, AI response storage | Replaced by Laravel chat APIs/service; visitor messages remain server-persisted behind the per-browser token. Replies currently return JSON rather than streamed tokens. |
| `src/routes/media.$.ts` | Downloads media from private Supabase Storage bucket and serves `/media/*` | Retained same-origin proxy to Laravel private-storage `/api/v1/media/*`, preserving public media URL. |
| `src/routes/api/advisor.ts`, `src/lib/advisor.server.ts` (removed) | AI endpoint and Lovable AI gateway | Replaced with Laravel `/api/v1/advisor`; server API key stays in Laravel. |
| `src/lib/chat.server.ts` (removed), `src/lib/chat-flow.ts` | AI response generation/flow logic | Chat data and AI moved to Laravel; existing `chat-flow.ts` remains covered by its unit tests. |

### Admin database/auth/storage/realtime clients

| File | Current direct Supabase use | Replacement |
|---|---|---|
| `src/components/admin/AdminApp.tsx` | Sign in/up/out, session subscription, role lookup | Laravel Sanctum login/logout/me; signup may create unprivileged users only if retained; no automatic role grants. |
| `src/components/admin/LeadsPanel.tsx` | Read/update enquiries and partners; realtime enquiries | Replaced with Laravel staff endpoints and polling; status and CSV export remain. |
| `src/components/admin/InboxPanel.tsx` | Read/update conversations, read/insert messages, realtime subscriptions | Replaced with Laravel staff chat endpoints and polling. |
| `src/components/admin/PagesPanel.tsx` | CMS CRUD and hero image upload | Laravel CMS CRUD and media endpoints. |
| `src/components/admin/NavPanel.tsx` | Navigation CRUD | Laravel navigation staff endpoints. |
| `src/components/admin/SeoPanel.tsx` | SEO override CRUD | Laravel SEO staff endpoints. |
| `src/components/admin/MediaPanel.tsx` | Private bucket list/upload/delete | Laravel Storage endpoints protected by staff auth. |
| `src/components/admin/LendersPanel.tsx` | Lender CRUD | Laravel lender endpoints; preserve provenance and partner relationship values. |
| `src/components/admin/CompanyPanel.tsx` | Read/update company settings | Laravel company settings endpoints. |
| `src/components/admin/KnowledgePanel.tsx` | Knowledge CRUD | Laravel knowledge endpoints. |
| `src/components/admin/WhatsAppPanel.tsx` | Read/update `whatsapp_flow_settings` | Laravel staff-only flow settings endpoints. |

### Files with no direct Supabase dependency (retain unless integration work identifies otherwise)

| File group | Files | Migration note |
|---|---|---|
| TanStack app boot/routing | `src/router.tsx`, `src/server.ts`, `src/routeTree.gen.ts`, `src/routes/README.md`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json` | Retain TanStack Start/Router/SSR; route tree remains generated. |
| Public pages not listed above | `src/routes/index.tsx`, `about.tsx`, `admin.tsx`, `asset-finance-calculator.tsx`, `business-loan-calculator.tsx`, `contact.tsx`, `eligibility-guide.tsx`, `faqs.tsx`, `funding-advisor.tsx`, `get-funding.tsx`, `glossary.tsx`, `how-it-works.tsx`, `invoice-finance-calculator.tsx`, `legal.tsx`, `lenders.tsx`, `partners.tsx` | Keep UI/routes; audit their use of `getSiteData`, CMS functions, forms or lender functions (already mapped above). |
| Shared site components | `src/components/SiteShell.tsx`, `CompanyDetails.tsx`, `CmsArticle.tsx`, `EnquiryForm.tsx`, `LenderList.tsx`, `ChatWidget.tsx`, `QuoteStart.tsx`, `Calculator.tsx` | Preserve design; replace only data/auth API calls. |
| Admin UI modules | All eleven panel files listed above | Preserve admin workflows/design. |
| UI primitives and hooks | `src/components/ui/*`, `src/hooks/use-mobile.tsx` | No Supabase callsites found; retain unchanged. |
| Domain and display logic | `src/lib/finance.ts`, `services.ts`, `menu.ts`, `guides.ts`, `extra-pages.ts`, `more-loans.ts`, `lender-facts.ts`, `quote-flow.ts`, `service-icons.ts`, `utils.ts` | Retain local domain logic; lender-backed numerical comparisons must continue deriving only from visible product-matched lender rows. |
| Infrastructure/error helpers | `src/lib/error-capture.ts`, `error-page.ts`, `lovable-error-reporting.ts` | Retained; removed stale Supabase comment and unused AI run-ID helper. |
| Tests | `src/test/app-routing.test.tsx`, `chat-flow.test.ts`, `finance.test.ts`, `get-funding.test.tsx`, `lender-facts.test.ts`, `quote-flow.test.ts`, `setup.ts` | Existing tests need adapted mocks/API coverage and expanded Laravel feature tests after implementation. |
| Public/static assets | `public/*`, `src/assets/*`, styles, package/lock/config files | Keep visual assets and CSS; update only environment/dependency/config documentation. |

## Feature and authorization inventory

- Public SSR reads: menu, SEO overrides, saved company identity/history/services, published CMS pages/posts, visible lenders, published sitemap slugs.
- Public writes: enquiry and partner forms, server validated before privileged insert; website chat uses opaque per-browser visitor token and server-side persisted messages.
- Staff CRUD: leads/partners status, CMS pages/blog, menu, SEO, media, lenders, company settings, knowledge base, WhatsApp flow settings, conversations and agent replies.
- Auth: current admin has sign-in, sign-up, sign-out and a role lookup; the repository instruction explicitly removes automatic first-admin assignment. Laravel must never grant admin/editor at signup. Admins are manually assigned roles.
- Admin inbox updates: polling replaces the former Supabase subscriptions in `LeadsPanel` and `InboxPanel`; it is not a realtime transport.
- Storage: private `cms-media` object bucket, staff-only management, site image access through `/media/*`.
- AI/third party: Lovable AI gateway used by `/api/chat` and `/api/advisor`; do not remove or replace during DB migration. Live WhatsApp receiver/send is not implemented and must remain disclosed as a limitation.
- Trust/business rules from repository instructions: only confirmed lender relationships are labelled partners; loan numeric summaries derive from visible product-matched directory rows; legal/about use saved company identity and history/services; chat visitor data never becomes directly browser-accessible database access.

## Cutover blockers / validation

- Production data cannot be migrated from the source SQL files alone; they define schema and seed statements, not a dump of current production records, auth users, or private bucket objects. A separately secured export/import is required before cutover; never delete the Supabase project.
- Confirm deployment domains before setting Sanctum stateful domains, CORS, session cookie domain/SameSite/Secure values.
- Local PHP is 8.2.12, so Laravel 13 (requires PHP 8.3+) is not compatible with this workstation. Use Laravel 12 as the latest compatible major unless the runtime is upgraded.
- Verify real media inventory and AI gateway credentials in deployment; keep credentials out of frontend bundles and examples.
- Laravel feature tests now cover public filters, validated lead submission, admin/editor policy, visitor-token chat scope, AI-paused acknowledgements and signup role safety. They pass on SQLite. Frontend tests/build and local SSR/sitemap checks have also passed. MySQL execution, production-domain browser cookies, live AI calls, production data/media export/import, and cutover remain unverified; run MySQL migration checks before deployment. Conventional ESLint still reports Prettier formatting violations in touched UI files.
