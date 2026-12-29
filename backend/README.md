# RoastMyTube — Backend

Express + MongoDB backend handling Google OAuth 2.0, YouTube Data API v3 integration,
and the AI roast engine.

## Setup

```bash
cp .env.example .env   # fill in secrets
npm install
npm run dev            # nodemon; http://localhost:5000
```

## Environment (`.env`)

See `.env.example`. Key variables:
- `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SESSION_SECRET`
- `MONGO_URI` (empty → in-memory dev fallback)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- `YOUTUBE_REDIRECT_URI`, `YOUTUBE_API_KEY`
- `AI_PROVIDER` (`gemini`|`openai`), `GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENAI_MODEL`
- `FRONTEND_URL`, `COOKIE_SECURE`

## API routes

### Auth (`/api/auth`)
| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| GET | `/google` | – | Return Google login URL (sets CSRF state cookie) |
| GET | `/google/callback` | – | OAuth callback → create/find user, set session, redirect to `/analysis` |
| GET | `/me` | ✅ | Current user |
| POST | `/logout` | ✅ | Clear session cookie |

### YouTube (`/api/youtube`)
| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| GET | `/connect` | ✅ | Return YouTube auth URL (separate consent) |
| GET | `/callback` | – | OAuth callback → store encrypted tokens, redirect |
| GET | `/status` | ✅ | Connection status + granted scopes |
| GET | `/preview` | ✅ | Transparent summary of what will be analyzed |
| POST | `/refresh` | ✅ | Refresh stored access token |
| POST | `/disconnect` | ✅ | Revoke token at Google + clear local data |

### Roast (`/api/roast`)
| Method | Route | Auth | Purpose |
|--------|-------|------|---------|
| POST | `/generate` | ✅ | Gather YT data → AI roast → persist |
| GET | `/history` | ✅ | Past roasts |
| GET | `/:id` | ✅ | Single roast (must belong to user) |
| DELETE | `/:id` | ✅ | Delete a roast |
| DELETE | `/user/data` | ✅ | Delete ALL user data + revoke YouTube |

### Misc
- `GET /api/health`, `GET /api/meta` (feature availability flags)

## Design decisions

- **Two OAuth intents.** Login (`openid,email,profile`) and YouTube
  (`youtube.readonly`) are separate, explicit consent steps. State is a signed JWT
  cookie carrying a nonce (CSRF) + purpose; for YouTube it also carries the user id.
- **Encrypted tokens.** `YouTubeConnection` stores `accessToken`/`refreshToken` via
  encrypted virtuals (AES-256-GCM). Plaintext never touches the DB or the client.
- **Graceful degradation.** Missing scope / empty results / quota (429) / forbidden
  (403) each return a clean, typed error the frontend can present.
- **No private data.** Only subscriptions, liked-video titles, and channel topic
  categories are read. Private watch history is out of scope by design.
- **AI safety.** The prompt forbids hateful/discriminatory content; output is validated
  against a schema. Missing API key → explicit `ai_not_configured` error (no fake data).
