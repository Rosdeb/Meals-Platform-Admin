# Meals Pro — Platform Admin

The owner's control panel for the **Meals Pro** mess-management platform. It is used by the platform team, not by mess managers (they use **Meals-Admin**). From here you can see who is using the app, manage users and messes, approve Premium payments, answer support tickets, send notifications and switch ads on or off.

It talks to the **Meals-Backend** API (NestJS + PostgreSQL).

## Features

| Page | Path | What it does |
|---|---|---|
| **Dashboard** | `/` | Live users right now (refreshes every 30 s), total users, messes and open tickets, plus a quick ads on/off switch |
| **Users** | `/users` | Search and page through all accounts; delete an account |
| **Messes** | `/messes` | Search messes, open one for details, set its plan (Free / Premium for N days), delete a mess |
| **Subscriptions** | `/subscriptions` | bKash payments waiting for review. **Approve** gives the mess Premium (no ads for all members, 12 months of history) and notifies every member; **Reject** notifies the payer |
| **Support Tickets** | `/tickets` | Read tickets, reply, and change their status |
| **Notifications** | `/notifications` | Send a push + in-app notification to **all users** or to **one user** |
| **Ads Control** | `/ads` | Remote kill switch for AdMob ads in the mobile app, with no app update needed |
| **Analytics** | `/analytics` | Growth and usage charts |

## Tech stack

- **React 19** + **TypeScript**, built with **Vite**
- **React Router** for pages, **TanStack Query** for data fetching and caching
- **Axios** for API calls (adds the login token and refreshes it automatically)
- **Tailwind CSS** for styling, **lucide-react** for icons
- **oxlint** for linting

## Getting started

### Requirements

- Node.js **22** (same as the backend)
- A running **Meals-Backend** (local or on the server)

### Setup

```bash
npm install
cp .env.example .env      # then set the backend address
npm run dev               # http://localhost:5173
```

### Environment

| Variable | Example | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | Backend API address, including the `/api/v1` prefix |

Use `https://api.your-domain.com/api/v1` in production. Vite builds this value into the site, so it is public. Never put secrets in a `VITE_` variable.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally to check it |
| `npm run lint` | Run oxlint |

## Project structure

```
src/
├── App.tsx              Routes; everything except /login needs a login
├── main.tsx             App entry
├── components/
│   └── Layout.tsx       Sidebar, header, and shared UI (Card, PageHeader, Toggle…)
├── lib/
│   ├── api.ts           Axios client + every backend call (one function per endpoint)
│   └── auth.ts          Login / logout and the stored session
└── pages/               One file per page (Dashboard, Users, Messes, Subscriptions…)
```

To add a backend call, add a function to `src/lib/api.ts` and use it in a page with `useQuery` / `useMutation`.

## Backend endpoints used

| Area | Endpoints |
|---|---|
| Login | `POST /auth/login`, `POST /auth/refresh` |
| Stats | `GET /platform/stats`, `GET /platform/analytics`, `GET /platform/live-users` |
| Users | `GET /platform/users`, `DELETE /platform/users/:id` |
| Messes | `GET /platform/messes`, `GET /platform/messes/:id`, `DELETE /platform/messes/:id`, `POST /platform/messes/:id/subscription` |
| Payments | `GET /platform/subscriptions`, `POST /platform/subscriptions/:id/approve`, `POST /platform/subscriptions/:id/reject` |
| Support | `GET /support/tickets/all`, `POST /support/tickets/:id/admin-reply`, `PATCH /support/tickets/:id/admin-status` |
| Notifications | `POST /platform/notifications/broadcast`, `POST /platform/notifications/user/:id` |
| Ads | `GET /config/ads`, `PATCH /config/ads` |

## Deployment

It is a static site: `npm run build` produces `dist/`, which any static host can serve (Cloudflare Pages, Netlify, Vercel, or Nginx on the VPS).

1. Set `VITE_API_BASE_URL` to the production API **before** building.
2. `npm run build`
3. Upload `dist/`. Configure the host to send every unknown path to `index.html` (single-page app routing), otherwise refreshing `/users` gives a 404.
   - Nginx: `try_files $uri /index.html;`
   - Netlify / Cloudflare Pages: a `_redirects` file with `/* /index.html 200`

## Security (read before going live)

> **Known issues. Fix these before the panel is used in production.**

1. **The `/platform/*` and support-admin endpoints have no server-side protection.** In the backend they are marked `@Public()`, so anyone who knows the API address can list users, delete users and messes, approve payments, grant Premium and send notifications, without logging in. The login screen here only hides the pages in the browser; it does not protect the API.
2. **The admin email and password are written in `src/lib/auth.ts`.** They ship inside the built JavaScript (anyone can read them in the browser) and are in the git history.

Fix: the backend needs a platform-admin check on every admin endpoint (for example a list of admin user IDs or an `isPlatformAdmin` flag, checked by a guard), the hard-coded credentials must be removed so the panel logs in with the normal account login, and the exposed password must be changed.

Other notes:
- `.env` is ignored by git; `.env.example` is the template.
- The login token is kept in `localStorage`. Keep the panel's domain free of third-party scripts.
