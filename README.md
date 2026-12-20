# Idea Machine v1.0.0

Independent hiring challenge submission for The Moon Devs. Not affiliated with or endorsed by The Moon Devs.

## Features
- Film and Music release kits: five titles, description, hashtags and thumbnail hooks.
- English, Tamil, Hindi and Japanese generation with genre and tone controls.
- Editable output, individual section regeneration, copy actions and UTF-8 TXT export.
- Live release preview with local PNG/JPEG/WebP thumbnails (10 MB limit).
- Browser-local history of 20 generations; restore, delete and clear.
- Persistent light/dark themes and responsive navigation.

## Stack
Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Lucide, Zod and Groq.
Server-only integration with JSON validation and request size, origin and rate checks. No authentication or database.

## Local setup
Requires Node.js 22+ and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

On Windows use `Copy-Item .env.example .env.local` only if the destination does not exist.
Set `GROQ_API_KEY` in `.env.local` using your Groq console key. Optional `GROQ_MODEL` defaults to `openai/gpt-oss-20b`.
Restart after configuration changes. Open http://localhost:3000 or the port printed by Next.js.
Never commit credentials. `.env.example` contains no secret. The API sends one completion request without a per-request model catalog lookup.
Sanitized diagnostics omit credentials, briefs and generated text.

## Verification
```sh
npm run typecheck
npm run lint
npm run build
node tests/audit-api.mjs
node tests/audit.mjs
node tests/audit-overlays.mjs
node tests/audit-security.mjs
```
Browser audits need a running app, valid Groq key and Playwright Chromium (`npx playwright install chromium`). Set `AUDIT_BASE_URL` for another port. Live requests consume provider quota.

## Production
```sh
npm run build
npm start
```
Configure server environment variables on your host; never use client-prefixed credentials.
Repository: https://github.com/sudharsantp/TheMoonDevs

## Privacy and limitations
Briefs are sent to Groq. Theme and history stay in this browser; manual edits are not automatically saved to history.
Thumbnails remain local and are not persisted in history. Failed requests preserve output.
AI may embellish facts or produce awkward phrasing; review before publishing. Rate limiting is process-local, not distributed.
