> Historical validation of the email-only version. Current dashboard validation and changed acceptance behavior are documented in [dashboard.md](dashboard.md).

# Validation — September 15, 2026

## Completed

- `pnpm test:account-deletion`: 33 passed, 0 failed.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm build`: passed with the deletion API listed as a dynamic route.
- `pnpm lint`: no errors; 11 existing unused-variable warnings in unrelated pages, app layout, app-download hero and support form.
- `git diff --check`: passed.

The focused tests execute the production parser, HTTP handler, rate limiter, configuration and SMTP delivery function. Coverage includes all Passenger/Driver/both × EN/AR/FR combinations, international/Arabic/Persian phone input, missing consent, invalid fields, payload byte limits including chunked bodies, same-origin/native callers, configuration failure, pending SMTP, failed/rejected SMTP, recipient restrictions, no unverified automatic emails, and throttle expiry.

## Browser through real local SMTP transport

Ran the built Next.js production server on localhost:3100 with synthetic credentials and a local-only SMTP fixture. The fixture negotiates STARTTLS with a test certificate trusted only by the test server process. Certificate validation remains enabled. No real user accounts or external inboxes were used.

- English Driver page (`?app=driver`) selected Driver correctly; submit with optional fields empty returned HTTP 202.
- The SMTP fixture received one message with the **same reference** as the UI and API response.
- Arabic Passenger page at 390×844 accepted Arabic digits.
- Forced SMTP recipient rejection returned HTTP 503; UI showed an error, preserved phone input and allowed a deliberate retry.
- After restoring SMTP acceptance, retry returned 202 and the receipt appeared; fixture contained exactly two accepted messages across both successful flows.
- No horizontal overflow on the mobile form or EN/AR privacy and terms deletion sections.
- All four legal sections displayed the seven-day policy and a working link to the form.
- GET `/user-ms/v1/user/account-deletion-requests` returned 200 with no language redirect.
- Existing local-only 404s for Vercel analytics and a previously referenced missing icon were observed; no deletion-flow JavaScript error was observed.

Fixture source: `tests/smtp-fixture.cjs`. Run separately with `node tests/smtp-fixture.cjs`; it prints the local certificate path. Start the website with `NODE_EXTRA_CA_CERTS` set to that path, `EMAIL_HOST=127.0.0.1`, `EMAIL_PORT=2465`, synthetic EMAIL_USER/EMAIL_PASS, and `ACCOUNT_DELETION_EMAIL_TO=admin@example.test`. The fixture never relays email. Its local control port 2466 supports POST `/fail` and `/accept`, and GET returns captured synthetic messages. Do not expose these fixture ports publicly.

## Existing SMTP configuration

Verified TLS connection and SMTP authentication using the existing local `.env` configuration: passed. **No message was sent to the real administration inbox.** This check proves credential/connectivity validity at the time of testing, not production deployment, inbox placement or staff completion.

## Explicit limits

- No website deployment, commit or push performed.
- No mobile app, native code or existing backend modified; previous Places work was outside this workspace and untouched.
- No actual account deactivation or erasure performed.
- Production form submission and inbox delivery still need verification after deployment.
- In-memory rate limiting is process-local; an edge limit is required for production replicas.
- Actual deletion execution, ownership challenges, completion notices and applicable retention schedules remain administration responsibilities, documented in `operations.md`.
