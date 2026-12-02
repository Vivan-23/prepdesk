# Google sign-in

The Cloud account page offers **Continue with Google**. It opens the configured Supabase project's `/auth/v1/authorize?provider=google` endpoint. Google credentials stay in Supabase; the browser only uses the publishable key.

There are two different return URLs:

| Setting | URL |
| --- | --- |
| Google Cloud → OAuth client → Authorized JavaScript origins | `https://vivanshah.netlify.app` |
| Google Cloud → OAuth client → Authorized redirect URIs | `https://jytjrkedtsfcpmcrchdm.supabase.co/auth/v1/callback` |
| Supabase → Authentication → URL Configuration → Site URL | `https://vivanshah.netlify.app/` |
| Supabase → Authentication → URL Configuration → Redirect URLs | `https://vivanshah.netlify.app/cloud.html` |

Enable Google under Supabase Authentication → Sign In / Providers and save the Google Client ID and Client Secret there. Supabase's OAuth Server feature is not required for this flow.

After Google completes authentication, Supabase redirects to `/cloud.html` using its implicit session flow. The site removes the token fragment from the address bar, verifies the access token with Supabase `/auth/v1/user`, saves the existing cloud session format, and loads imported gym history. Google provider tokens are not retained. Email-link sign-in remains available as a secondary option.

Use the same email as the existing Supabase user to retain account-linked activity. Check the Account ID on the Cloud page against `PATH_USER_ID` used by the Sheets importer if records do not appear.

Tests cover the redirect, successful callback, missing/rejected tokens, cancellation, and the existing post-sign-in gym fetch. They do not automate a personal Google account login.

Reference: https://supabase.com/docs/guides/auth/social-sign-in/auth-google
