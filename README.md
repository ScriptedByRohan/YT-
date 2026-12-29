# 🔥 RoastMyTube — Your YouTube History Is Judging You

An AI-powered entertainment app that connects to your YouTube account, analyzes your
subscriptions and likes, and roasts your digital personality — friendly, savage, or
absolutely brutal.

> Built as a complete full-stack application: real Google OAuth 2.0, real YouTube Data
> API v3 integration, and a real AI roast engine (Gemini / OpenAI). No mocked user data.

---

## ✨ Features

- **Secure Google OAuth 2.0** with HTTP-only, SameSite session cookies.
- **Two distinct permissions**: Google *login* (`openid,email,profile`) and YouTube
  *data* (`youtube.readonly`) are requested separately and explicitly.
- **YouTube analysis** via the official Data API v3: subscriptions, liked videos,
  channel topic categories. No private watch history is accessed.
- **Transparent preview**: before roasting, you see *exactly* what will be analyzed.
- **AI Roast Engine** (Gemini or OpenAI) producing 5 categories — Personality,
  Subscription, Likes, Digital Personality, and a Brutal Verdict — plus a roast score,
  funny personality, and "most embarrassing" picks.
- **Adjustable intensity**: Friendly 🤝 · Savage 🔥 · Absolutely Brutal 💀.
- **Shareable results**: download the roast card as a PNG, copy to clipboard, regenerate.
- **Privacy controls**: revoke YouTube access and delete all stored data in one click.
- **Premium dark UI** with Framer Motion animations, responsive on desktop & mobile.

---

## 🧱 Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Vite, React Router, Framer Motion, Axios, Context API |
| Backend  | Node.js, Express, Mongoose (MongoDB), Google OAuth 2.0, YouTube Data API v3 |
| AI       | Google Gemini **or** OpenAI (configurable) |
| Security | Helmet, CORS, rate limiting, encrypted tokens (AES-256-GCM), HTTP-only cookies |

---

## 🚀 Quick start

You need **three** external things configured before the full flow works:
1. A **Google OAuth client** (for login + YouTube).
2. The **YouTube Data API v3** enabled in that Google project.
3. A **Gemini or OpenAI API key** for the roast engine.

Then run the backend and frontend.

### 1. Backend
```bash
cd backend
cp .env.example .env        # then fill in GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GEMINI_API_KEY, MONGO_URI
npm install
npm run dev                 # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env        # optional; Vite proxies /api to localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

Open http://localhost:5173 and click **Connect Your YouTube**.

---

## 🔐 Google Cloud setup (required)

1. Go to [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (type: *Web application*).
3. Add **Authorized redirect URIs**:
   - `http://localhost:5000/api/auth/google/callback`
   - `http://localhost:5000/api/youtube/callback`
4. Enable the **YouTube Data API v3** for the project.
5. Copy the Client ID + Secret into `backend/.env`.

> The OAuth client and the YouTube scope share the same Google project. Login and
> YouTube access are still requested as **separate, explicit consent steps** in the app.

---

## 🤖 AI provider

Set in `backend/.env`:
- `AI_PROVIDER=gemini` + `GEMINI_API_KEY=...`, **or**
- `AI_PROVIDER=openai` + `OPENAI_API_KEY=...` (optional `OPENAI_MODEL`, default `gpt-4o-mini`).

If no key is set, the app returns a clear "AI not configured" error instead of faking data.

---

## 🗄️ Database

MongoDB via Mongoose. Set `MONGO_URI`. If `MONGO_URI` is empty, the backend falls back to
an **in-memory store (dev only)** so the API still boots — data will not persist. Use a real
MongoDB for anything beyond local smoke tests.

---

## 📁 Project structure

```
roastmytube/
├── backend/
│   ├── src/
│   │   ├── config/      env, db (Mongoose + fallback)
│   │   ├── utils/       encryption (AES-256-GCM), cookies, logger, in-memory store
│   │   ├── middleware/  auth, rate limit, validation, error handling
│   │   ├── models/      User, YouTubeConnection, Roast
│   │   ├── services/    googleOAuth, youtubeService, aiRoastService
│   │   ├── controllers/ auth, youtube, roast
│   │   └── routes/      auth, youtube, roast
│   ├── server.js  app.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/         axios client + auth/youtube/roast modules
    │   ├── context/     Auth + Toast providers
    │   ├── components/  layout (Navbar/Footer), ui, roast (cards, score, share)
    │   └── pages/       Landing, Login, Analysis, RoastResults, Privacy, NotFound
    ├── index.html  vite.config.js
    └── .env.example
```

---

## 🛡️ Security notes

- OAuth tokens are **encrypted at rest** (AES‑256‑GCM) and only decrypted server-side.
- Sessions are **HTTP-only, SameSite=Lax** cookies; no secrets reach the browser.
- All Google/YouTube/AI calls happen **server-side only**.
- Rate limiting on auth and AI endpoints; helmet + CORS hardening.
- Users can **revoke** YouTube access (token revoked at Google) and **delete all data**.
- The app never accesses private watch history and requests the minimum scope.

See `backend/README.md` and `frontend/README.md` for deeper detail.
# YT-
