# Vercel storage and admin settings — September 16, 2026

Completed following explicit approval to create private storage and connect the administration settings. No deployment was performed.

## Resources

- Project: `carna-website-v1`
- Private Blob store: `carna-account-deletion`
- Store ID: `store_MtUT9sdzIGAQmH58`
- Region: `iad1`
- Connection: Production, Preview and Development
- Storage credential: `BLOB_READ_WRITE_TOKEN`, connected by Vercel to all three environments; also added to the ignored local `.env`.

## Administration settings

`ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` were copied from the existing local `.env` to all three environments. Production/Preview values were created as sensitive settings; Development values are encrypted. No secret values are recorded in this document.

The Development settings were read back and compared with the original effective local settings: all values matched exactly. This includes the password's literal dollar sign.

Note about dotenv: `vercel env pull` returns that dollar sign literally in its generated file. Next.js dotenv expansion would treat it as interpolation unless escaped. The original local `.env` retains its correctly escaped password; it was not overwritten by a Vercel pull. Vercel runtime environment settings contain the literal password and do not need dotenv escaping. If manually pulling settings into a Next.js dotenv file later, preserve the escape for dollar signs in secret values.

## Real-cloud verification

1. Submitted one explicitly synthetic request through the production intake handler, backed by the new private Blob store. Received HTTP 202 after durable storage.
2. Started a separate Node process to read the record through the authenticated administration handler, confirming persistence beyond a process lifetime.
3. Verified the request reference, phone and app scope matched the saved record.
4. Unauthenticated administration access returned HTTP 401.
5. Unauthenticated access to the private Blob URL returned HTTP 403.
6. Removed only the synthetic verification record and confirmed it was no longer retrievable.

No email was sent and no real account was disabled or deleted. No production user data was created by this test.

## Next step

Deploy the updated website to activate the new code and settings on the public site. Until that deployment, the existing public site remains unchanged. After deployment, verify `/admin/login`, `/admin/deletion-requests`, and one controlled form submission in the browser.
