# Production checks

Follow [the setup instructions](README.md#vercel-deployment). Keep preview and production databases, secrets and scopes separate. Vercel Preview cannot use the production scope. For a preview with writes, set SITE_URL to the exact preview origin and use a dedicated nonproduction scope. Optional services can remain disabled in previews.

1. Back up the target. Run the idempotent setup script with a direct migration connection. It creates missing tables and indexes and adds the rejected flag with a false default. Existing approvals and visitor records are preserved.
2. Grant the runtime role schema usage, SELECT, INSERT, UPDATE and DELETE on studio_notes, studio_limits and studio_visitors, and USAGE on the identity sequence. Use an appropriate connection pool. Each instance allows at most three connections. Test the provider's TLS chain and compatibility with the statement timeout before launch.
3. Check the deployed origin matches SITE_URL exactly. Redirect aliases to it before accepting writes. Rebuild after a domain change to refresh the sitemap, robots and preview URLs.
4. On a private staging database, confirm that anonymous counts do not increase. Opt in with a real browser, refresh to verify deduplication, then withdraw. Check a pending message with the [owner CLI](README.md#owner-inbox-and-moderation). Verify rejection, approval and final deletion. Avoid posting test notes to the public site.
5. Confirm HTTPS, CSP, private API responses, email contact, artwork and article links. Verify backups and retention. Monitor database usage and review the manual moderation queue. Rolling back code should preserve the data and the additive migration.
