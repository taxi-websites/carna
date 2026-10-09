> September 16: [Vercel storage and admin settings are configured and verified](vercel-setup.md). Public deployment is still pending.

> The latest follow-up adds a protected dashboard and private Vercel Blob storage. See [Dashboard, setup and updated validation](dashboard.md). The email-only status below is the earlier implementation baseline.

# Account deletion requests — Carna website

The former no-op deletion form now submits to a real Next.js email intake endpoint for Carna Passenger, Carna Driver, or both. Administration receives a reference and verified-processing instructions at `info@carnaapp.com`. Success is returned only after SMTP acceptance. The request does not itself delete or deactivate an account.

The product owner confirmed a two-day-to-one-week processing period after identity verification. The form, API and legal notices consistently publish the **maximum of seven calendar days**, with completion notification and any shorter legal deadline taking precedence.

## Documents

- [Mobile integration and Codex handoff](mobile-handoff.md)
- [Deployment, administration workflow and store notes](operations.md)
- [Validation and limits](validation.md)
- [Files changed in this task](changes.md)

## Status

| Item | Result |
| --- | --- |
| Next.js intake API and web form | Implemented |
| Passenger, Driver and both account scopes | Implemented |
| EN/AR web form and legal updates | Implemented |
| EN/AR/FR API communication locale | Implemented |
| Unit tests | 33 passed |
| Production build and TypeScript | Passed |
| Lint | 0 errors, 11 pre-existing warnings |
| Browser → Next.js → local SMTP | Passed, including rejection/retry |
| Existing SMTP connection/authentication | Verified; no real message sent |
| Production deployment and inbox delivery | Not performed |
| Actions in the two mobile applications | Handoff provided; app files untouched |
| Actual account/data erasure and completion notices | Administration must operate and verify |
| Guaranteed store approval | Cannot be inferred from this change |

No dependencies were added. Existing pnpm migration changes and lockfile state were preserved. No mobile, native or existing microservice code was touched.
