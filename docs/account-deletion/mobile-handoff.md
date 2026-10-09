> Dashboard follow-up: requests are now saved in private Vercel Blob before optional email notification. HTTP 202 confirms a saved request. See [dashboard setup](dashboard.md).

# Passenger and Driver: website deletion request handoff

Implemented in `carna-website`. Preserve the prior Places, trip, location, receipt and deactivation work. No mobile or existing microservice files were modified by this task.

## Preferred mobile integration

Add a separate, easy-to-find **Request account deletion** action in account settings. Keep **Deactivate account** honest and separate. Open the external browser directly to:

- Passenger: `https://www.carnaapp.com/en/delete-account?app=passenger`
- Driver: `https://www.carnaapp.com/en/delete-account?app=driver`
- Arabic: replace `/en/` with `/ar/`.
- French: the website currently supports EN/AR only. Use `/en/` and clearly label it as English, or build a French native form using the API below. Do not link to `/fr/` (404).
- Shared account: users can select both roles on the form. Administration must verify scope and explain cross-role consequences.

Do not put a phone number, access token, user ID or email in the URL. Do not require a separate support email or phone call. Do not log out/deactivate merely because the link was opened or a request was submitted. Submission is not deletion. The admin team initiates ownership verification through an existing account contact and sends completion confirmation after actual deletion.

Owner-confirmed processing commitment: **within 7 calendar days after identity verification**, starting verification promptly, with any shorter applicable legal deadline taking precedence. This is a maximum, not a mandatory cooling-off period. Receiving mailbox: `info@carnaapp.com`.

## Alternative: native form API

Use the **website origin** (`https://www.carnaapp.com`) as a separate transport base. This Next.js endpoint does not exist on the existing microservice gateway unless explicitly routed there by deployment infrastructure.

```ts
export const WEBSITE_API = {
  USER: {
    ACCOUNT_DELETION_REQUESTS: "/user-ms/v1/user/account-deletion-requests",
  },
} as const;
```

No admin credential, SMTP credential or mobile bearer token is required or should be sent. This is public, unverified intake, including for people unable to log in. It cannot delete, disable, fetch, or reveal the existence of an account.

### GET the same path

No-cache metadata. `available` checks server configuration, not ongoing SMTP connectivity. A later POST can still fail.

```json
{
  "status": "SUCCESS",
  "data": {
    "available": true,
    "processingDays": 7,
    "processingStarts": "after_identity_verification"
  }
}
```

### POST the same path

Content-Type: `application/json`. Payload:

```json
{
  "accountType": "driver",
  "phone": "+21620000000",
  "email": "",
  "reason": "",
  "locale": "en",
  "confirmDeletion": true
}
```

- `accountType`: `passenger`, `driver`, or `both`.
- `phone`: account phone in international `+` format, 7–15 digits. Spaces/punctuation and Arabic/Persian digits are normalized. Syntax validation does not prove ownership or account existence.
- `email`: optional, max 254 characters. It is unverified, so not used as proof of ownership or for an automatic response.
- `reason`: optional, max 2,000 characters. No passwords, OTPs or document uploads.
- `locale`: `en`, `ar`, `fr`; explicit preferred communication language.
- `confirmDeletion`: literal `true`, after an explicit confirmation describing permanent account and associated data deletion.
- `website`: omit; reserved empty honeypot on the web form.

Only HTTP **202**, `status: SUCCESS`, and `data.state: REQUESTED` represent a confirmed submission:

```json
{
  "status": "SUCCESS",
  "data": {
    "requestId": "1fb3a03a-9f0d-4e8d-8db7-8d4d2389e7ad",
    "receivedAt": "2026-09-15T12:00:00.000Z",
    "state": "REQUESTED",
    "identityVerified": false,
    "processingDays": 7,
    "processingStarts": "after_identity_verification"
  }
}
```

Display and retain the reference in the screen until the user leaves. Explain that deletion is pending verification and manual processing. Do not say "Account deleted" or mark the account as disabled.

Error envelope: `{ "status": "ERROR", "error": { "code": "..." } }`.

| HTTP | Code | Client behavior |
| --- | --- | --- |
| 400 | `INVALID_JSON`, `INVALID_REQUEST` | Correct input; preserve form values. |
| 403 | `ORIGIN_NOT_ALLOWED` | Browser must call its own origin. Native clients omit Origin. |
| 413 | `PAYLOAD_TOO_LARGE` | Limit request size (12,288 bytes max). |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Send JSON. |
| 429 | `RATE_LIMITED` | Honor `Retry-After: 900`; do not retry automatically. |
| 503 | `SERVICE_UNAVAILABLE`, `STORAGE_FAILED` | No confirmed receipt; preserve input and allow a deliberate retry. |

Disable double submission while pending. Set a reasonable timeout (web uses 45 seconds). No automatic POST retries: Storage/network timeouts can occur after the mail server accepted a message. There is no durable exactly-once guarantee or idempotency API; administration consolidates duplicates. Do not claim absence of a request merely because the client timed out.

## Store and build handoff

Before store submission, deploy the website, configure SMTP on the host, verify one controlled request actually arrives in `info@carnaapp.com`, and connect the action in **both** apps. The website's local build alone does not deploy it or change installed apps.

- Google Play deletion URL: `https://www.carnaapp.com/en/delete-account` (can also use the role-specific URL per app).
- Privacy URL: `https://www.carnaapp.com/en/privacy-policy#account-deletion`.
- The administration must actually verify and delete data, not call the old `DELETE /user-ms/v1/user/me` endpoint and stop at `DISABLED`.
- Finish the mobile project's required regression checks before its build. These website changes do not themselves require a mobile prebuild/native rebuild.
