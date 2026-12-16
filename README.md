# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Laravel API

The backend lives in [`backend/`](backend/README.md). For local full-stack development, configure `frontend/API_URL` and `frontend/VITE_API_URL` to the Laravel API (default `http://localhost:8000`), copy `backend/.env.example`, set MySQL 8 credentials, then run `php artisan migrate --seed` and `php artisan serve` from `backend/`. For separate production hosts, build the frontend with `VITE_API_URL` set to the public API origin and set `API_URL` to the API origin in the TanStack server environment. Configure Laravel CORS and Sanctum using the deployment domains as described in [`backend/README.md`](../backend/README.md). See [API v1 documentation](docs/api-v1.md) and the [migration inventory](docs/supabase-migration-inventory.md).

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
