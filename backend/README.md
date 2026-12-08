# Business Capital Atlas API

Laravel 12 REST API for the TanStack Start frontend. Local PHP 8.2 is compatible with Laravel 12; Laravel 13 needs PHP 8.3 or later.

## Local development

1. Install PHP 8.2+, Composer, and MySQL 8.0.16+. JSON/TEXT default expressions require MySQL 8.0.13+, and the migration uses enforced CHECK constraints available from 8.0.16.
2. From `backend/`, copy `.env.example` to `.env`, set the MySQL connection and `APP_URL`, then run `composer install` and `php artisan key:generate`.
3. Set the same frontend origin in `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS`. For local Vite at `http://localhost:3000`, use that host/port and `VITE_API_URL=http://localhost:8000` in the root `.env`.
4. Run `php artisan migrate --seed` and `php artisan serve --host=localhost --port=8000`.
5. From the repository root, run `npm install` once and `npm run dev`. The frontend keeps TanStack Start SSR and fetches Laravel using `API_URL` on the server and `VITE_API_URL` in the browser.

The seed creates default site settings, initial FundingMate knowledge, WhatsApp flow, first blog post and navigation list from the checked-in SQL migrations. Singleton settings and WhatsApp flow rows are seeded only when absent, preserving staff edits on subsequent seed runs. To create the initial admin account, set `ADMIN_SEED_PASSWORD` in `backend/.env` or the deployment secret manager before seeding; `ADMIN_SEED_EMAIL` defaults to `admin@digizenehq.com`. The password is hashed, and re-seeding does not overwrite an existing account's password.

## Environment and production

Use `backend/.env.example` as the backend template and root `.env.example` for frontend API origins. Set production secrets in the deployment secret manager, never in source control or a `VITE_*` variable. Generate a unique `APP_KEY` for each environment. Configure MySQL credentials, `APP_URL`, exact CORS origins, Sanctum stateful hostnames and session cookie domain/security settings for the real domains. Use HTTPS and secure cookies in production. Keep the browser and API on the same registrable domain where possible so first-party Sanctum cookies work reliably.

The default queue and cache drivers use MySQL. Redis is optional and is not required by current functionality. `LOVABLE_API_KEY` must be set only in the Laravel server environment for FundingMate and Funding Advisor. Laravel's `local` filesystem keeps `cms-media` private; configure durable private storage/backups for production and retain `/media/*` API delivery. Admin inbox refresh currently uses polling in place of database realtime subscriptions, and chat replies are returned as JSON rather than streamed tokens.

Deploy by installing Composer dependencies, setting secrets, running `php artisan migrate --force`, building the frontend with the API URL, and starting the Laravel API plus the TanStack Start SSR server. Ensure `storage/` and `bootstrap/cache/` are writable and queue workers are run only if queued jobs are later introduced.

## Data migration / cutover

The checked-in PostgreSQL SQL files are schema/seed migrations, not a production data dump. They do not contain current Supabase users, live CMS edits/leads/chat, or private media objects. Export those records and files through an authorized, secured process, transform PostgreSQL arrays to JSON and UUID references to the Laravel UUID user IDs, import them into MySQL and verify row counts before switching traffic. Keep the Supabase project and its data intact until the new deployment and backups are verified. Do not use a blank database as a production cutover.

Signup never grants staff roles. If the optional admin seed is not configured, create the user through the signup UI, then from `backend/` run `php artisan staff:grant person@example.com admin`. If an existing user needs a password reset, run `php artisan staff:password person@example.com`; it prompts for the password without echoing it. Both are operator-run commands, and the role grant is idempotent.

## Verification

Run `php artisan test`, `php artisan migrate:fresh --seed` (only against a disposable local/test database), and from the repository root run `npm test`, `npm run lint`, and `npm run build`. The migration and feature suite have so far been exercised on SQLite; run them against a disposable MySQL 8.0.16+ database before production. Cross-origin session checks require a browser with the actual configured domains; the Laravel test environment cannot validate production cookie policy or external AI availability. Chat/advisor use the Lovable gateway Responses API to preserve the existing model integration; live calls require a configured key and have not been verified here.

API contracts: see [`../docs/api-v1.md`](../docs/api-v1.md). Repository callsite audit: [`../docs/supabase-migration-inventory.md`](../docs/supabase-migration-inventory.md).
