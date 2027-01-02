# Anubhav’s Studio

A Next.js portfolio for Anubhav Gupta’s software engineering, backend and AI work. [Veyrpath](http://127.0.0.1:3100/projects/veyrpath), [StockPilot](http://127.0.0.1:3100/projects/stockpilot) and [ResolveDesk](http://127.0.0.1:3100/projects/resolvedesk) each have a direct case study. The [professional overview](http://127.0.0.1:3100/overview) works without starting the tour.

## Open in VS Code

Open the repository root with **File → Open Folder**. Choose **Terminal → New Terminal** and PowerShell. The existing Windows checkout is at `F:\Anubhav-studio`. For a fresh copy, run `git clone https://github.com/Anubhavg04/Anubhav_Studio.git` and open the resulting Anubhav_Studio folder.

Use Node.js 24.11 or newer in the 24.x line, npm, and PostgreSQL with its command-line utilities. On this Windows machine the tools are in PostgreSQL 18's bin directory. Adjust the first line for another installation.

```powershell
$env:Path = 'C:\Program Files\PostgreSQL\18\bin;' + $env:Path
Get-Command node, npm.cmd, initdb, pg_ctl, pg_isready
npm.cmd ci
npm.cmd run db:local
npm.cmd run db:setup
npm.cmd run dev
```

Open [http://127.0.0.1:3100/](http://127.0.0.1:3100/). Use this exact origin for writes. Stop the app with Ctrl+C before switching between dev and preview on port 3100.

`scripts/local-db.mjs` starts a dedicated PostgreSQL cluster on 127.0.0.1 port 55439, creates `.cache/pg-studio` and generates a private `.env.local` on first use. Preserve the cluster and its keys together. If Windows reserves 55439, stop the local cluster first if running, change only the port in the generated `.env.local` URL to 45439, then run `npm.cmd run db:local` again. The test suite accepts only those two loopback ports. Run `npm.cmd run db:local` and `npm.cmd run dev` for later sessions. Run `npm.cmd run db:setup` after schema updates, including the moderation update. Stop the database with `npm.cmd run db:stop`.

To use your own isolated database, skip the cluster helper, copy `.env.example` to `.env.local` in a fresh checkout, fill in the six settings below and run `npm.cmd run db:setup`. The integration tests require the dedicated helper cluster. The tour and overview can run without secrets. Counts and notes show an unavailable state when unconfigured.

## Production build and tests

Run the commands below with the dedicated local database started. `npm.cmd test` launches isolated production servers on ports 3112 and 3113 and exercises the schema on a disposable database. Complete the build before running tests.

```powershell
npm.cmd run build
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run preview
```

In another terminal in the same folder, run the Chrome checks. Chrome must be installed. The scripts save temporary results in `.cache/qa/`.

```powershell
npm.cmd run qa
node tests/navigation.mjs
node tests/visitor.mjs
node tests/audio.mjs
node tests/speech.mjs
```

## Owner inbox and moderation

The protected interface is a command-line tool in `scripts/moderate.mjs`. There is no public admin page. **No notification emails are sent.** Check the inbox manually. In the local environment run `npm.cmd run moderate -- list`.

For the hosted site, create a private `.env.owner` on your own computer containing only the deployed `SITE_URL` and matching `ADMIN_TOKEN`. Use the final HTTPS origin without a path. Open a fresh terminal with neither variable already exported, since shell variables override env files. Keep this file out of Git. The commands below use an example ID of 42. Replace it with the ID from the list and choose only the intended action.

```powershell
node --env-file=.env.owner scripts/moderate.mjs list
node --env-file=.env.owner scripts/moderate.mjs approve 42
node --env-file=.env.owner scripts/moderate.mjs reject 42
node --env-file=.env.owner scripts/moderate.mjs delete 42
```

- **List** shows the newest 100 messages with ID, date, name, text and status. Use `list 42` to retrieve IDs below 42.
- **Approve** publishes a note. The public list shows the 30 most recent approved messages.
- **Reject** hides a note, including one previously approved. You can approve it again before expiry. Pending and rejected notes expire 30 days after submission during subsequent cleanup.
- **Delete** permanently removes the message. Review personal information before approving.

The tool sends a bearer credential to `/api/moderation` over HTTPS or local loopback. The owner does not need a database password to review messages. A 401 indicates failed authentication. For a 503, check server settings, schema and PostgreSQL connectivity.

## Vercel deployment

When ready to launch, import **Anubhavg04/Anubhav_Studio** from GitHub into Vercel. Use the repository root, Next.js preset, Node.js 24.x, `npm ci`, `npm run build` and default output. Use the dynamic Next.js runtime. Configure **Production** variables before building.

| Server variable | Value |
| --- | --- |
| SITE_URL | Exact canonical HTTPS origin. Used by metadata, sitemap, robots and request origin checks. |
| METRIC_SCOPE | `production` for the live site. Keep local and preview records separate. |
| DATABASE_URL | Dedicated PostgreSQL runtime connection string. Remote connections use certificate verification. |
| STUDIO_SECRET | Stable independent random key for visitor and rate-limit digests. |
| ADMIN_TOKEN | Separate private random key for the owner inbox. Required to enable guestbook storage. |
| TRUSTED_IP_HEADER | Optional. For a direct Vercel deployment verify the proxy chain and use `x-vercel-forwarded-for` only if the edge sets a single trusted address. Leaving it blank shares rate limits. |

Generate each secret separately on a trusted machine using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep each at least 32 characters. Never prefix credentials with NEXT_PUBLIC_. Keep production secrets out of Preview and Development.

Before the first deployment, apply `server/schema.sql` to a dedicated production database using a migration login. Put just its DATABASE_URL in a private `.env.migration` file. From a terminal with no exported DATABASE_URL run `node --env-file=.env.migration scripts/setup.mjs`. Keep the migration login separate from Vercel. Back up an existing database before an upgrade. See [deployment details](DEPLOYMENT.md) for permissions and checks.

Visitor counting requires explicit opt-in. A visible room checks in every 30 seconds. Active covers the last 90 seconds and total covers distinct retained browser IDs. The administration interface is for guestbook messages only. See [security and privacy](SECURITY.md).

## Files to edit

| Area | Files |
| --- | --- |
| Profile, roles, introductions, education, current work and skill groups | `content/studio.ts` exports person, now and toolkit. `components/Profile.tsx` and `components/World.tsx` render them. `app/layout.tsx` sets metadata. |
| Resume | `content/studio.ts` lists filenames. `server/resume.ts` checks approved files in `public/resume/`. `app/resume/page.tsx` resolves the destination. |
| Projects and evidence | `content/projects.ts` owns the ordered list and Veyrpath and StockPilot. `content/features.ts` defines ResolveDesk. `components/Exhibition.tsx`, `components/Tour.tsx` and `app/projects/[slug]/page.tsx` use the list. |
| Navigation and layout | `content/studio.ts` defines scenes. `components/Shell.tsx` handles header and route clicks. `components/World.tsx` renders the dock. `components/useSceneNavigation.ts` handles arrows and wheel gestures. `app/polish.css` sizes the viewport and dock. |
| Character performance | `components/Host.tsx`, `components/journey.ts`, `content/camera.json`, `public/loft/` |
| Voices, captions and effects | `components/Audio.tsx`, `content/audio.json`, `public/audio/`. Source recordings live in `audio/masters/`. `scripts/sound.mjs` encodes them via `npm.cmd run audio`. The browser plays local clips. |
| Writing and guide | `content/writing.ts`, `content/guide.ts`, `components/Ask.tsx` |
| Database | `scripts/local-db.mjs`, `scripts/setup.mjs`, `server/schema.sql`, `server/db.ts`, `app/api/[feature]/route.ts` |

To change the resume, put a sanitized owner-approved PDF under `public/resume/` using a name in the `resumes` array in `content/studio.ts`. The current first choice is `software-engineer.pdf`. The first available file wins. Without one, `/resume` redirects to `/overview#resume` for printing. Rebuild after changes.

## Assets and evidence

Only the runtime WebP artwork, MP3 clips and sample product screenshots are needed to run the site. Source scenes, uncompressed audio, archived work and delivery recordings are kept locally. The optional asset-generation commands require those local sources. The web fonts and icon notices are in [third-party notices](public/third-party-notices.txt).

ResolveDesk’s public implementation is the Node.js prototype. Its README describes the Python and FastAPI design. Keep those implementation claims separate when updating the case study. The lab uses illustrative data.

[Architecture](ARCHITECTURE.md) · [Vercel Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Vercel request headers](https://vercel.com/docs/headers/request-headers)
