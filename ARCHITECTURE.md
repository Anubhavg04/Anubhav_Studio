# Studio architecture

The App Router renders each room at its own URL through app/page.tsx or app/[scene]/page.tsx. Direct links, page metadata and case-study text are server-rendered. The root layout calls connection() and applies the per-request CSP. Profile.tsx renders /overview independently of the animated world. The compatibility route /resume uses server/resume.ts to redirect to the first available approved file or /overview#resume. Only /overview is in the sitemap. The case pages use content/projects.ts with a small ProductDemo interaction for captured steps, a retrieval example or an inventory trace. The path field of each case produces a native details group that remains usable with JavaScript disabled. The menu and no-script links provide a short route to professional content.

## Moving around

- Shell.tsx owns the header, day and night treatment, the shared AudioProvider and motion preference. Only unmodified same-origin clicks between the six studio locations use the native history API. The App Router synchronizes usePathname with browser history. Normal navigation still works on direct entry, reload, modified clicks and links to other pages.
- World.tsx retains the previous stop while the new URL takes effect. Film mounts only the departure and arrival plates, samples the Blender curves from content/camera.json, and moves the architecture and foreground at different rates. Adjacent stops add a walk cycle. Adjacent moves last 1.16 seconds. Longer jumps take 690 ms and omit the walker. Captions, the rail, arrow keys and a new wheel gesture remain available throughout. Phone composition interpolates the crop. There is no runtime Blender, WebGL or model dependency.
- journey.ts also supplies the dialogue and the ordered head, eye, arm and body poses for Host.tsx. The current room has a transparent first pose before its action sheet decodes. A cue changes the text and animation together. Replaying a cue, unmounting the room and pausing release timers. Reduced motion, tab visibility, explicit pause and Skip motion can all bypass travel.
- Exhibition.tsx and Board.tsx place live DOM over the measured Blender screen and board. Each has a second conventional control. The SVG graph, host caption, step explanation, enlarged board and conflict color derive from one trace. Movement is supplemental. The graph remains legible as a still. On the guestbook page the desk object and the conventional button share one native dialog and submission path.
- At rest a low-priority request warms adjacent plates on ordinary connections. Reduced-motion and data-saver preferences suppress that warmup. The application serves WebP with a smaller source for narrow viewports. The professional routes do not request the loft artwork.
- The editable scenes, rig and source recordings stay in the local production workspace. The site uses only the exported assets.

## Local animation and sound production

- components/Atmosphere.tsx and app/cinema.css align day and night layers with the 16:9 camera gate. Each room has sky, leaf and city masks. Switches, birds, steam, illuminated rack indicators and dust respond to room, time and motion state. The original camera stays fixed during reading.
- scripts/moonlight.py and scripts/notes.py reuse the local Blender source. scripts/pack-world.mjs packs the plates and poses under public/loft. Rendering requires the original editable files. Serving and building use the exports alone.
- scripts/score.mjs reads the supplied 48 kHz stereo WAV from audio/incoming, adds cyclic margins and exports public/audio/theme.mp3 plus original bird and air effects with content/score.json. The 32-second music loop spans seconds 1–33 in the padded file. Existing speech stays in content/audio.json.
- components/Community.tsx draws a pen stroke only after the guestbook API returns HTTP 202 and confirms a pending note. The client leaves moderation and publication to the existing server.
- On the local production preview, run `node tests/cinema-audio.mjs` to check the loop, gain, route continuity, navigation interruption and simulated guestbook outcomes. `node tests/cinema-bench.mjs after` samples Chrome frame intervals during five keyboard transitions. Use the same script with `before` on the original build for comparison. These measurements include local navigation and rendering overhead.
- `node tests/cinematic.mjs` records a local walkthrough with the actual browser audio output, using the local welcome master for synchronization. It writes delivery/Anubhav-Studio-Living-World.mp4 and never submits a note.

## Companions and reading

Audio.tsx exposes one mixer through the persistent layout. After a gesture, the approved theme can continue through App Router links, including case studies and the overview. A hard reload requires another gesture. The mixer suspends in hidden tabs. Music, ambience and dialogue each have a separate gain before master volume. Voices duck the first two buses. Room effects stop on exit. It tracks the first delivered introduction for each guide cue across case study visits and lets a visitor replay speech. The World film and BookCorner share Host.tsx’s Nook poses. A single active cue drives the speaker, gesture selection, captions and narrow-screen subtitle. The /reading route renders the published articles on the server.

The project index in content/projects.ts includes Veyrpath, StockPilot and the typed ResolveDesk record from content/features.ts. Retired material in internal/ has no runtime imports. Old project URLs redirect to /projects through next.config.ts.

## Navigation and visitor tools

World.tsx keeps the room scrollable between the header and dock. On desktop, app/polish.css extends the artwork under both bars while reserving space for text and controls. The monitor and whiteboard offsets use the screen coordinates in content/camera.json. useSceneNavigation.ts handles unmodified arrows outside controls and groups wheel events into distinct gestures only on non-scrolling scenes. Room links and gestures share the App Router history. The header keeps Ask Nook available without storing room visits.

Ask.tsx and Challenges.tsx load on demand. The guide uses local keyword rules and room context to select typed references in content/guide.ts. A future retriever can return the same answer and sources shape. Keep the existing path allowlist, unknown-answer behavior and privacy expectations. There is no chat history or network model. The browser loads ordinary destination pages when a visitor follows a reference.

The inventory exercise uses a pure transition model in content/challenges.ts. It demonstrates a lost update, stale version failure and two conflict outcomes. The citation exercise uses the very same chunks, similarity and draft templates as Retrieval.tsx. Pattern.tsx provides the optional algorithm exercise in the lab. Challenge state expires when the dialog closes.

## Server

- proxy.ts assigns a per-request nonce and sends the policy through the request and response. The layout calls connection() to render pages with that nonce. Serve these pages dynamically.
- app/api/[feature]/route.ts implements GET and POST for visits, notes and moderation. server/db.ts owns the bounded postgres.js connection pool, configuration checks, keyed rate buckets and cleanup. server/validation.ts bounds JSON before parsing. No auth or tracking SDK is loaded in the client.
- The idempotent initial schema is server/schema.sql. studio_visitors uses (scope, visitor) as its primary key. studio_notes is an identity-keyed table with separate approval and rejection flags with a deduplication constraint. studio_limits implements fixed windows with atomic increments. The API never accepts scope, approval status or the server timestamp from visitors.
- A stored random UUID represents one opted-in browser profile. Only its server-keyed digest and last check-in reach the visitor table. The footer fetches aggregate counts even without consent. With consent, updates happen on studio entry, on visibility changes and every 30 seconds in visible studio rooms. An active browser checked in during the last 90 seconds. The total counts distinct retained IDs. Tabs share storage, refreshes update one row and clearing storage may count again. The quick view and case-study pages do not send heartbeats. No human, country or location inference.
- Retention cleanup runs on first use of a new rate window. Last seen over 365 days, unapproved notes over 30 days and expired limits are pruned. An idle service will retain rows until next use. Withdrawing consent clears the local ID and requests server deletion. Approved notes remain until moderated. Use separate production credentials and a separate database.

## Extension

Coordinate the scene manifest in content/studio.ts with World.tsx, journey.ts, the Blender marks, set builder, camera path, packing script and CSS crops. Update both tour and case content when adding an exhibit. The lab copy lives in content/flows.ts and the matching node positions, paths and readouts are in Board.tsx. Update tests/browser.mjs and recheck both wide and compact layouts.
