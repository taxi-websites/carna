# Administration dashboard

> September 16, 2026: private storage is now created and connected, admin settings are configured on Vercel, and a real-cloud write/read/access-control test passed. See [setup evidence](vercel-setup.md). Website deployment remains separate.

## Access

- Dashboard: `/admin/deletion-requests` (also accessible through `/admin`).
- Sign in: `/admin/login`.
- Username and password are stored in the ignored local `.env` as `ADMIN_USERNAME` and `ADMIN_PASSWORD`, using the values supplied by the owner.
- `ADMIN_SESSION_SECRET` is a generated server-side signing key.
- The password's dollar sign is escaped in the dotenv file so Next.js does not interpret it as variable interpolation. In Vercel's environment settings, enter the literal password, without dotenv quotes or escaping.
- No registration, identity provider, authentication SDK, admin password in client code, or mobile-app credential is introduced.

The server checks the shared credentials and issues an eight-hour HttpOnly, SameSite=Strict signed cookie (Secure in production). Changing the username, password or signing key invalidates existing sessions. Both the page and its data endpoint require a valid session. Login has a process-local attempt limit; use Vercel firewall limits across replicas if needed.

## What the dashboard shows

Each record contains the request reference, received time, Passenger/Driver/both scope, account phone, optional email and reason, and preferred language. Search and application filters work on the records loaded so far; Load more fetches the next 25. Refresh fetches the first page again. Selecting a row opens its details and a Copy reference action.

This is a read-only inbox. It does not verify identity, mark an account deleted, erase backend data, or send a completion notification. Contact details supplied in a request are still unverified. Follow the administration procedure in `operations.md`.

## Permanent storage on Vercel

Use a **private Vercel Blob store**, connected to this project. The repository now includes `@vercel/blob` 2.8.0.

- Each request is an independent immutable JSON object under `account-deletion/requests/`.
- Paths contain a time-derived key and random reference, never the phone or email.
- The SDK always requests private access. There is no public upload route or direct Blob URL sent to the browser.
- Requests are saved before email notification. HTTP 202 means the request was saved for administration; email failure does not lose the request or incorrectly invite resubmission.
- Missing storage or a failed write produces 503; no success receipt is generated.
- There is deliberately no local-disk or `/tmp` fallback on Vercel.
- Blob data is read through the authenticated server API with caching disabled.
- Scope the store/token to this site and apply the approved retention/deletion procedure to these request records too.

Credentials: either `BLOB_READ_WRITE_TOKEN`, or linked `BLOB_STORE_ID` with Vercel-managed `VERCEL_OIDC_TOKEN`. A connection to a public store is unsuitable; create/select **Private**. Connecting the store and deploying are separate actions.

### Vercel setup

1. Connect a private Blob store to the website project using Storage in Vercel, or the reviewed CLI command:

   ```sh
   vercel blob create-store carna-account-deletion --access private --yes --environment production --environment preview --environment development
   ```

2. Add `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` to the intended Vercel environments using the corresponding local `.env` values. These are server-only, never `NEXT_PUBLIC_` variables.
3. Pull Blob credentials into an ignored environment file for local verification. Do not overwrite the existing local admin credentials or commit any environment file.
4. Deploy the updated website. Test a controlled form submission and check that its reference appears in the dashboard after signing in. Delete the synthetic test record through the storage administration tools after verification.

Use a separate preview store if preview deployments should not read production request data. Blob usage is subject to the Vercel account's plan and usage billing; no paid-plan upgrade is needed by this code.

## Updated API behavior

The public endpoint and response schema remain unchanged:

`POST /user-ms/v1/user/account-deletion-requests`

The acceptance boundary is now **durable storage**, rather than SMTP acceptance. Success still returns `state: REQUESTED` and `identityVerified: false`, never `DELETED`. New failure code: `STORAGE_FAILED` (503). `SERVICE_UNAVAILABLE` means storage is not configured. SMTP failures are logged by reference and do not change a successfully persisted response to an error.

Admin APIs:

- `POST /api/admin/session`: same-origin JSON login, `{ username, password }`.
- `DELETE /api/admin/session`: same-origin logout and cookie expiry.
- `GET /api/admin/deletion-requests?cursor=...`: cookie-authenticated private listing. 401 without authentication; 503 when storage is unavailable.

## Validation

- 44 focused tests passed: original form/transport coverage adapted for durable acceptance, plus credentials, tampered/expired sessions, credential rotation, cookie flags, origin checks, unauthorized listing, storage failures, independent private records, pagination, and save-before-notification ordering.
- Next.js production build and TypeScript passed.
- ESLint: zero errors, 11 pre-existing unrelated warnings.
- Browser: the owner-provided credentials worked through the actual login endpoint, including the password's literal dollar sign. Wrong login was rejected, cookies were HttpOnly/Secure/SameSite=Strict, logout returned the list API to 401, and missing storage appeared as an error rather than an empty inbox.
- Synthetic browser responses exercised application filtering, Arabic text search, detail selection and a 390px mobile layout without horizontal overflow. These synthetic records were not shipped or persisted as real requests.
- Real cloud write/read verification passed on September 16, 2026; the synthetic record was removed afterward. No historical email-only requests are automatically imported.
