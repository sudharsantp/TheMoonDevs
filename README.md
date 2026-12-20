# TheMoonDevs

**From idea to release.** An independent AI studio publishing assistant created for The Moon Devs hiring challenge, without affiliation or endorsement.

## Problem and features

Creators spend valuable production time packaging releases. MoonDraft turns film and music briefs into five YouTube titles, a description, relevant hashtags and three thumbnail hooks through real Groq inference. It includes language and tone controls, editable output, title selection, a YouTube-style preview, clipboard actions, TXT export and a 20-generation browser-local history.

## Stack and architecture

### Folder structure

```text
src/app/                  Next.js pages, metadata, global styles and HTTP route
src/components/           Workspace, reusable logo, auto-growing textarea, modal/drawer
src/lib/                  Shared validation and inferred types; browser generation and history helpers
src/server/               Server-only Groq integration and prompt construction
public/brand/             Crescent SVG, optimized PNG favicon, supplied reference screenshot
tests/                    Reproducible browser, API, security and overlay audits
```

### AI request lifecycle

1. The workspace validates the creative brief using shared Zod schemas.
2. The browser generation helper posts to `/api/generate` with a timeout.
3. The HTTP route checks origin, rate limits, request size and input validation.
4. The server-only Groq module reads environment credentials, verifies model availability, and builds messages from the separate prompt module.
5. Groq returns JSON; response validation rejects malformed content before it reaches the workspace.
6. The workspace updates the editable kit and the local-history helper persists the latest 20 original generations. Failed regeneration preserves existing output.

The workspace retains UI orchestration to avoid unnecessary context providers or state libraries. Shared types are inferred from validation schemas rather than duplicated. `server-only` prevents accidental browser imports of the credential-bearing integration.

Branding remains independent: the supplied image is a website screenshot, retained as `public/brand/supplied-reference.png` for reference only. It is not used as MoonDraft's logo or favicon. The reusable logo and metadata use MoonDraft's crescent assets. The screenshot contains third-party branding and does not imply endorsement.

Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Lucide and Zod. The client posts a validated brief to `/api/generate`. The Node server verifies the configured model against Groq's live model catalog, requests JSON output and validates the result before returning it. Secrets never enter client code. Failed regeneration retains the previous kit. No authentication or database.

## Local setup

Requires Node.js 22 LTS and npm.

```sh
npm ci
cp .env.example .env.local
# Edit .env.local with your Groq API key
npm run dev
```

Open http://localhost:3000. On Windows use `Copy-Item .env.example .env.local` if the destination does not already exist.

Obtain a key from https://console.groq.com/keys. Set `GROQ_API_KEY` on the server only. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`. Restart the dev server after configuration changes. Every request checks model availability via Groq's authenticated `/openai/v1/models` endpoint. If unavailable, choose a currently supported chat model from the Groq console supporting `response_format: {type: "json_object"}`. JSON-object mode is used with strict application-side Zod validation, not a provider-enforced JSON schema.

## Verification

```sh
npm run typecheck
npm run lint
npm run build
```

Manual acceptance: generate Film/English and Music/Tamil kits with a valid key; inspect language and accuracy; edit/select/copy titles; edit all sections; export UTF-8 TXT; restore/delete/clear history; check mobile width and keyboard focus; exercise missing/invalid keys, provider rate limits, offline requests and timeouts. Never use mock content as an API fallback.

## Vercel

After approval, import [sudharsantp/MoonDraft](https://github.com/sudharsantp/MoonDraft) into Vercel using its Next.js preset. Set `GROQ_API_KEY` and `GROQ_MODEL` in Vercel environment settings, deploy and verify generation. Ensure the plan supports the route's 60-second maximum duration. Nothing is deployed automatically by this project.

## Privacy and limitations

- Briefs and settings are sent to Groq. History stays in the browser, without encryption, and can be cleared. Avoid confidential material on shared devices.
- Six requests per minute per forwarded IP, a 20 KB streamed body limit, field bounds and upstream timeouts provide basic demo protection. In-memory limits reset on cold starts and do not coordinate between serverless instances. Forwarded IP trust depends on the hosting proxy. Use an edge/WAF limit and provider spending limits for public traffic; this is not robust distributed abuse prevention.
- Model availability and quotas vary. AI output requires human review. No invented metadata should be trusted.
- History stores original successful results, not subsequent edits; export edited kits before leaving. Local storage may be disabled or full.
- Fonts load from Google Fonts with system fallbacks. No external thumbnail generation.

## Future improvements

Durable edge rate limiting, editable saved drafts, broader cross-browser regression coverage, provider-schema capability selection, accessibility audit and multilingual quality evaluation.

## Reproducible release audit

UI refinement: the brief card aligns to the top; editable titles wrap; description and hashtag fields expand with bounded scrolling; narrow dropdown groups stack. Development indicators are disabled. Audit screenshots restore genuine AI titles before capture and are generated in an isolated browser context, so test edits never populate a user's production history. The prompt requests compact, language-aware thumbnail hooks and explicitly forbids unsupported creative and production details; this reduces but cannot eliminate model embellishment.

With the development server running and a valid local Groq configuration:

Run scripts from the repository root. Set `AUDIT_BASE_URL` when testing a server on a port other than 3000 (for example `http://localhost:3001`). Live AI tests depend on provider availability and model output; they deliberately fail rather than substitute fake results.

```sh
npx playwright install chromium
node tests/audit.mjs
node tests/audit-api.mjs
node tests/audit-security.mjs
node tests/audit-overlays.mjs
```

The browser audit uses real AI requests (consuming quota), a separate browser context, real clipboard comparisons, downloaded TXT inspection, responsive screenshots, simulated browser network/rate-limit failures and history restoration. Windows clipboard line endings are normalized for comparison. Screenshots and result JSON are ignored by Git. `AUDIT_BROWSER_PATH` can optionally select an existing Chromium executable.

The API audit compiles the actual handler in memory and injects provider failures without modifying `.env.local`. The security audit compares the configured key against source, browser bundles and HTML without printing the credential. It requires existing development and production output. No Git history exists in the initial workspace; scan the eventual repository before publication. No exhaustive external/system log audit is claimed.

The overlay audit checks centered About and right-aligned History geometry at 375/768/1440 px, including scrolled-page opening, keyboard focus containment/restoration, Escape/backdrop/close dismissal, independent history scrolling, restore/delete/clear confirmation, dropdown interaction and reduced motion. Overlays use native modal dialogs with explicit fixed geometry to avoid Tailwind's margin reset overriding browser centering. Background scrolling is locked while open. Clear History remains a browser-managed confirmation; notifications remain viewport-fixed below the modal top layer.

Release audit: English film and Tamil music generation, title editing/selection/preview, all copy actions, TXT export, error preservation, history refresh/restore, and 375/768/1440 px layouts passed. TypeScript, lint, production build and dependency audit passed. Combining marks in Tamil/Hindi hashtags are now accepted. Human editorial review remains necessary: model-generated descriptions can still embellish facts despite the prompt. Distributed abuse controls and broader browser/accessibility testing remain production considerations.
