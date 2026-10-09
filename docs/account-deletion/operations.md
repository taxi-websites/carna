> Updated by the dashboard follow-up: the private Blob record is now the intake record, and email is supplementary. See [dashboard.md](dashboard.md) for current storage, authentication and acceptance behavior. The email-only implementation notes below describe the earlier baseline. The administration deletion procedure still applies.

# Operating manual account deletion

## Configuration and deployment

The website uses the existing `nodemailer` dependency. No database, paid SDK or new package is required. The administration mailbox is the intake record; this implementation does not add an admin dashboard or a database queue.

Set these **server-only** variables on the Next.js production host (local `.env` files are not deployed automatically):

```dotenv
EMAIL_HOST=smtp.example.com
EMAIL_PORT=465
EMAIL_USER=sender@example.com
EMAIL_PASS=replace-with-server-secret
# Optional dedicated override; defaults to the owner-approved info@carnaapp.com.
ACCOUNT_DELETION_EMAIL_TO=info@carnaapp.com
```

Port 465 uses implicit TLS; other ports require STARTTLS. Certificate validation remains enabled. The existing support form's `EMAIL_TO` is deliberately not reused: the owner specifically selected `info@carnaapp.com` for deletion requests. Do not expose any SMTP credential as a `NEXT_PUBLIC_` or `EXPO_PUBLIC_` variable.

The seven-calendar-day maximum is defined in `lib/account-deletion/policy.ts`, shared by the API, form and legal notices. This implements the owner's explicit two-day-to-one-week commitment after verification. Do not lengthen it without updating operational commitments and notices; applicable shorter legal deadlines prevail.

Production hosting must run the Next.js Node server / Node functions. Static export cannot implement email intake. Keep `/user-ms/v1/user/account-deletion-requests` on this website host; `proxy.ts` exempts it from language redirects. SMTP needs outbound connectivity and a request timeout sufficient for delivery (mail socket timeout: 20 seconds; web client: 45 seconds). No deployment or DNS/API-gateway changes were performed in this task.

After deployment:

1. GET the endpoint and confirm `available: true` (configuration only).
2. Submit one explicitly marked controlled test with a phone number you control; verify receipt of that reference in `info@carnaapp.com`, including spam/quarantine. Mark it as a test, never a real deletion.
3. Test a temporary delivery failure in staging: it must return 503, not a success receipt.
4. Link the form from account settings in both apps and supply the working URL in Google Play's Data safety form.
5. Monitor failures and the receiving mailbox. SMTP acceptance alone cannot establish inbox placement or that a staff member processed a request.

## Administration procedure

App scope, phone and supplied email are **unverified assertions**. The API never authenticates these fields or establishes the existence of an account.

- Assign a responsible staff member and track each reference in a restricted work queue. Review promptly and record the received time; do not leave requests unassigned until identity verification happens.
- Match to internal records privately. Initiate an appropriate ownership challenge through a phone/email **already associated with that account**. Never accept an arbitrary new email in the form as proof of ownership. Do not reveal account existence or private records to an unverified requester.
- Verify intentional deletion, and clarify scope if Passenger and Driver share an account. Avoid unnecessary documents, phone calls or support tickets. Do not require the user to start a second support flow.
- Record verification and the completion deadline. Do not treat seven days as a compulsory waiting period. Track any shorter applicable legal deadline from its required start time.
- Delete the account and associated personal data across the actual user, trip, saved-place, location, notification, document/storage and other relevant services and processors. Inventory the real systems first. **Calling the old `DELETE /user-ms/v1/user/me` and obtaining `DISABLED` does not complete this work.** This website does not perform that backend operation or implement data erasure.
- Handle legitimate obligations without blocking intake. For any retention exception, establish the actual legal basis, exact categories, purpose and duration/expiry with qualified local advice; inform the verified user. No retention durations, tax rules or financial obligations were invented in this task. The definitive retention schedule and backup/processor deletion procedures still need operator verification.
- Send completion confirmation to a verified account contact with the reference, what was deleted, and any retained categories/reasons/expiry. Never send a completed notice until erasure has been verified. Track delivery failures and follow up through a verified channel.
- Maintain an access-controlled completion record only for the approved retention period. Apply the same governance to the intake mailbox, exports and email-provider copies. Do not let email become indefinite storage of deleted users' personal data.

## Delivery, duplicates and abuse

- Only the configured administration recipient receives a message. User input is sent as plain text, never HTML or executable content. No arbitrary recipient, CC/BCC, attachment, file access or automatic email to an unverified contact is supported.
- A 202 response means the SMTP server accepted the administration recipient and the message. It does not mean ownership was verified, the email was read, or an account was deleted.
- SMTP/network failure returns 503 with no success receipt. An ambiguous timeout may happen after acceptance. Clients must not auto-retry; administration consolidates repeated requests by verified account, scope and reference. There is no durable idempotency guarantee.
- The form prevents in-flight double submission. Request size, field lengths, consent and international phone syntax are checked server-side. Browser cross-origin requests are rejected; the hidden honeypot rejects obvious form bots.
- A bounded process-local limiter allows three attempts per normalized phone per 15 minutes and 30 total attempts per minute. Phone keys are HMAC'd using a process-local secret. Limits reset on restart and are not shared across replicas. Configure an appropriate host/CDN rate limit for this exact endpoint before public release; do not treat the in-memory limiter as global protection. Do not trust client-supplied IP headers for throttling.
- Logs contain only a generated reference for delivery failures, without request/contact details, SMTP errors or credentials. Configure monitoring against the HTTP error rate and reference; the mailbox contains the actual request details.

## Store review notes (use only after live verification and mobile wiring)

Suggested factual reviewer note:

> Carna Passenger and Carna Driver expose “Request account deletion” in account settings, linking directly to our deletion form. Users can also submit the form without signing in or reinstalling the app. The form sends a referenced request to our administration team. We verify ownership using an existing account contact, complete permanent account and associated personal-data deletion within seven calendar days after verification (or sooner where law requires), and send completion confirmation to the verified contact. Deactivation is a separate operation and is not presented as deletion. Our privacy page explains deletion scope and lawful retention exceptions.

Do not submit this statement until the app action, live form, staff workflow and actual erasure process have been confirmed. It is a statement about behavior, not a promise of store approval.

Official guidance reviewed September 15, 2026:

- [Apple: Offering account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/): in-app initiation, direct website path, reasonable ownership verification, manual processing with a disclosed timeframe and completion confirmation; deactivation alone is insufficient. Avoid a required separate call/email/support process.
- [Google Play: Account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111): in-app initiation plus an accessible working external deletion resource; deletion of associated data, transparent timing and retention practices. A web form is an accepted intake option.

Implementation conclusion: this change supplies a real request intake and truthful notices. Store readiness additionally depends on deployment, mailbox receipt, both app links and actual staff-operated deletion. Those are not proven by a website unit test or build.
