# MAJORGLORY WEB CONTROL

This is an isolated admin area inside the existing `majorglorytravels` repository. It does not modify the Travels homepage.

## Current state

The dashboard UI and backend source are committed here. It is **not production-ready yet**: it needs the correct Supabase project access, database setup, an administrator account, deployment of the Edge Function, and configuration of the browser's project URL and publishable key.

## 1. Confirm the Supabase project

The previous project notes mention project ref `hmasvencxmriqqbkscpk`, but the current Supabase connection did not grant access to inspect it. Confirm this is still the intended project before running SQL or deploying anything.

## 2. Create the database table

In the confirmed Supabase project, open SQL Editor and run `web-control/schema.sql`.

The table has Row Level Security enabled and deliberately grants no direct table access to browser users. All administrative reads and writes go through the Edge Function.

## 3. Create an administrator

Create/sign up your own user through Supabase Auth. Then, from a trusted server-side/admin environment, assign this user the following **app metadata**:

```json
{ "role": "owner" }
```

Do not use user-editable metadata for administrator permissions. Do not share passwords or secret keys in GitHub or chat.

## 4. Deploy the Edge Function

Deploy `web-control/supabase/functions/site-control/index.ts` to the confirmed project as function name `site-control`. Keep JWT verification enabled when using the legacy JWT-based anon key. The function independently verifies the signed-in user and checks the protected `app_metadata.role` claim before performing any privileged action.

The function uses the project's server-side `SUPABASE_SERVICE_ROLE_KEY`; this key must never be added to the HTML or committed to GitHub.

## 5. Configure the dashboard

Edit `web-control/index.html` and replace:

- `YOUR_SUPABASE_PROJECT_URL` with the project's API URL.
- `YOUR_SUPABASE_PUBLISHABLE_KEY` with its publishable key (or legacy anon key if that is what the project currently uses).

Never put a secret key or service-role key in the browser.

## 6. Add managed websites

After setup, insert your websites into `public.managed_sites` from the Supabase SQL Editor, for example:

```sql
insert into public.managed_sites (name, website_url)
values ('Example Client', 'https://example.co.za');
```

## 7. Make each website respect its status

**Important:** Changing a row to `paused` does not automatically take a website offline. Each managed website must also include a small status check that reads its own public status from a separately designed public endpoint and displays its suspension page when paused. That public read endpoint is intentionally not exposed yet; it must be added and tested before relying on this system for real client billing enforcement.

## Dashboard URL

Once GitHub Pages is enabled for this repository, the dashboard path will be:

`https://cmstudiop-ops.github.io/majorglorytravels/web-control/`

This URL is a planned path, not a confirmation that GitHub Pages is currently enabled or that the dashboard is operational.
