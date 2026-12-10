# Laravel API v1

All application endpoints are prefixed with `/api/v1`. API responses are JSON. Public SSR loaders use these endpoints from the TanStack Start server; admin requests include Sanctum session cookies and CSRF headers.

## Public endpoints

| Method | Endpoint                                | Purpose                                                                 |
| ------ | --------------------------------------- | ----------------------------------------------------------------------- |
| GET    | `/site`                                 | Visible navigation, SEO overrides, saved company settings               |
| GET    | `/pages/{kind}/{slug}`                  | One published `page` or `post`                                          |
| GET    | `/posts`                                | Published posts, newest first                                           |
| GET    | `/published-slugs`                      | Published sitemap page and post slugs                                   |
| GET    | `/lenders?product={slug}`               | Visible lender directory; optional JSON product match                   |
| POST   | `/enquiries`                            | Zod and Laravel validated public enquiry submission                     |
| POST   | `/partner-applications`                 | Validated public partner application                                    |
| GET    | `/media/{name}`                         | Public site delivery for CMS media objects                              |
| GET    | `/chat?id={uuid}&token={visitor-token}` | Read only the visitor's own chat                                        |
| POST   | `/chat`                                 | Start/continue visitor chat, persist messages and get FundingMate reply |
| POST   | `/chat/handover`                        | Mark the visitor chat as moved to WhatsApp                              |
| POST   | `/advisor`                              | Run Funding Advisor AI with validated input                             |

## Authentication

Sanctum uses Laravel's first-party cookie/session mode. Before login, the browser requests `/sanctum/csrf-cookie`; unsafe requests send `X-XSRF-TOKEN` and cookies. The API exposes:

| Method | Endpoint         | Purpose                                                  |
| ------ | ---------------- | -------------------------------------------------------- |
| POST   | `/auth/login`    | Email/password login                                     |
| POST   | `/auth/register` | Create an unprivileged user (never assigns a staff role) |
| GET    | `/auth/me`       | Current user and assigned roles                          |
| POST   | `/auth/logout`   | Invalidate session and CSRF token                        |

Admin/editor roles are assigned manually by an operator. Example after identifying the user UUID: `php artisan tinker --execute="App\\Models\\UserRole::create(['user_id'=>'UUID','role'=>'admin']);"`. Never run that for an unverified account.

## Staff endpoints

Every `/admin/*` route requires `auth:sanctum` and `admin` or `editor` via `EnsureStaff` and policies. Resource paths are `enquiries`, `partner-applications`, `pages?kind=page|post`, `navigation`, `seo`, `lenders`, `company`, `knowledge`, and `whatsapp-flow`. Supported operations are GET list, POST create/upsert where applicable, PUT update and DELETE. Deleting enquiry/partner records requires the `admin` role; editors may read and update them.

| Method     | Endpoint                                  | Purpose                                                                       |
| ---------- | ----------------------------------------- | ----------------------------------------------------------------------------- |
| GET/POST   | `/admin/media`                            | List and upload CMS files                                                     |
| DELETE     | `/admin/media/{name}`                     | Delete a CMS file                                                             |
| GET        | `/admin/chat/conversations`               | Inbox list                                                                    |
| GET        | `/admin/chat/conversations/{id}/messages` | Conversation history                                                          |
| PATCH      | `/admin/chat/conversations/{id}`          | Change status/take over/close                                                 |
| POST       | `/admin/chat/conversations/{id}/messages` | Staff reply                                                                   |
| PUT/DELETE | `/admin/seo`                              | Upsert or remove a path override (path is in JSON body to safely support `/`) |

## Validation and operational notes

- Public forms enforce the existing field limits, consent requirement, and honeypot; their tables have no public read endpoint.
- Visitors can only access chat records using a matching visitor token. They cannot query staff APIs or database tables.
- CMS/public reads expose published pages, visible lenders and visible navigation only. Navigation rows also include `visible_in_footer`; the public footer renders only visible items with that flag enabled, grouped by Column (or Menu). Header menus ignore the footer flag.
- `pages` rows accept optional `hero`, `cta`, `faqs` and `sections` JSON payloads (see [dynamic pages](dynamic-pages.md)). The admin API returns them decoded as arrays/objects; older rows return `null` and render the default layout.
- Realtime subscriptions have been replaced in the UI with short polling: leads every eight seconds, inbox every three seconds. Reverb/SSE can replace polling if deployment requirements justify it.
- Error responses use Laravel's JSON validation format (`message`, `errors`); chat/advisor errors also include `error` for their user-facing handlers.
