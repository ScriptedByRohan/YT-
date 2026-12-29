# RoastMyTube — Frontend

React + Vite SPA with React Router, Framer Motion animations, and Context-based global state.

## Setup

```bash
cp .env.example .env   # optional; leave VITE_API_URL empty to use the Vite proxy
npm install
npm run dev            # http://localhost:5173
```

In dev, `/api/*` is proxied by Vite to `http://localhost:5000` (the backend), so cookies
are sent same-origin and `withCredentials` works over http. For a production build, set
`VITE_API_URL` to your deployed backend origin and configure CORS accordingly.

## Scripts
- `npm run dev` — Vite dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build

## Structure
- `api/` — typed Axios client + `auth`, `youtube`, `roast` modules (all `withCredentials`).
- `context/` — `AuthContext` (user + login/logout + server meta) and `ToastContext`.
- `components/layout/` — `Navbar`, `Footer`.
- `components/ui/` — `Loading`.
- `components/roast/` — `IntensitySelector`, `RoastScore`, `RoastCard`, `ShareCard`.
- `pages/` — `Landing`, `Login`, `Analysis`, `RoastResults`, `Privacy`, `NotFound`.

## Key flows
- **Landing** → "Connect Your YouTube" starts Google login → redirected to `/analysis`.
- **Analysis** → connect YouTube (separate consent) → review transparent preview → pick
  intensity → "Roast Me Now" (animated loading) → results.
- **RoastResults** → score, categories, share card (PNG download via `html-to-image`),
  clipboard copy, "Roast me again".

## Design
Dark, premium "slightly chaotic" aesthetic: fiery gradients, glass cards, subtle glows,
and purposeful Framer Motion transitions (route changes, scroll reveals, count-up score,
and the roasting loader). Fully responsive.
