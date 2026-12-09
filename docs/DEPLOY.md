# Deploying on Vercel

One Vercel project serves every shared realtor. The request's host picks the
realtor (see `packages/config/src/host.ts`). Each pull request gets its own
preview deployment. A standalone realtor is the same repo in a second project
with `TENANT_DEFAULT` set (see [NEW_REALTOR.md](NEW_REALTOR.md)).

The build needs no secrets: with no MLS credentials set, every realtor runs on
sample listings.

## 1. Create the project (once)

1. Go to <https://vercel.com/new> and sign in with GitHub.
2. Under **Import Git Repository**, pick `mnbrog/TellurideLiftstye`. If it isn't
   listed, click **Adjust GitHub App Permissions** and give Vercel access to
   that repository.
3. On **Configure Project**:
   - **Root Directory:** click **Edit** and choose `apps/web`.
   - **Framework Preset:** Next.js (detected).
   - **Build and Output Settings:** leave as they are. `apps/web/vercel.json`
     sets them: `pnpm install --frozen-lockfile`, then `pnpm build`, which
     runs `pnpm build:tenants` before `next build`.
   - **Environment Variables:** add `ENABLE_EXPERIMENTAL_COREPACK` = `1`, so
     Vercel uses the pnpm version pinned in the root `package.json`.
4. Click **Deploy**.

Until the app is merged into `main`, the production URL shows Vercel's own
`404: NOT_FOUND` page, because `main` has no app yet. Preview deployments of
pull request branches work straight away (step 3).

## 2. Settings to check after the first deploy

- **Settings → Git:** Production Branch is `main`. Every other branch gets a
  preview on each push, and Vercel comments the preview link on the PR.
- **Settings → Deployment Protection:** keep **Vercel Authentication** on for
  previews (the default). Previews let anyone who can open them switch
  realtors with `?tenant=`, so they should stay behind a login.
- **Settings → Environment Variables** (see `.env.example` for all of them):

  | Variable | Environment | Value |
  |---|---|---|
  | `ENABLE_EXPERIMENTAL_COREPACK` | All | `1` |
  | `TENANT_DOMAINS` | Production | `<project>.vercel.app=jw-group`, so the production URL shows JW Group before any real domain is attached |
  | `TENANT_FALLBACK` | All | `jw-group`: the realtor shown on any address that matches nothing else |
  | `TENANT_WILDCARD_DOMAINS` | Production | the platform domain, once there is one (step 4) |
  | `<PREFIX>_RESO_*` | Production (and Preview if wanted) | MLS credentials, when they arrive |

  Leave `TENANT_DEFAULT` empty in this project: it's for standalone projects.

## 3. Using previews

A preview URL (`…-git-<branch>-<team>.vercel.app`) has no realtor of its own,
so it shows `TENANT_FALLBACK` if set, otherwise the first tenant folder
(`jw-group`). Add `?tenant=<slug>` to switch; a cookie keeps that choice while
you click around.

`?tenant=` and the cookie only work on previews and locally. Production
deployments ignore both.

## 4. A wildcard domain for every realtor (optional)

To give each realtor an address like `jw-group.sites.example.com` with no
per-realtor setup:

1. Pick a platform domain (open question P2) and buy it or move it into Vercel.
   Wildcard domains need the domain's **nameservers** pointed at Vercel
   (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`), so Vercel can issue the
   certificates.
2. **Settings → Domains → Add**: `*.sites.example.com`.
3. Set `TENANT_WILDCARD_DOMAINS=sites.example.com` for Production, and redeploy.

Any `<slug>.sites.example.com` then serves that tenant folder. Unknown slugs get
the 404 page. These addresses always point at the production deployment.

## 5. A realtor's own domain

1. Put the domain in `domains` in `tenants/<slug>/config.ts` (already done for
   JW Group: `telluridelifestyle.com`).
2. **Settings → Domains → Add** the domain and its `www.`, and follow the DNS
   records Vercel shows (an A record for the apex, a CNAME for `www`).

**JW Group:** `telluridelifestyle.com` is their live site. Don't add it to
Vercel or change its DNS until launch day, and only with Michael's go-ahead.
Until then, use the production `vercel.app` URL or a wildcard subdomain.

Later, `pnpm new-realtor` can add domains through the Vercel Domains API
(`POST /v10/projects/{id}/domains`) with a `VERCEL_TOKEN`. Not built yet.

## 6. Deploying from the command line (optional)

```sh
npm install --global vercel@latest
vercel login
vercel link            # from the repo root; pick the project, root dir apps/web
vercel                 # preview deploy
vercel --prod          # production deploy
```

`vercel build` works locally too, to check the build the way Vercel runs it.

## Plan and cost

Vercel's Hobby plan is free but for non-commercial use only. A realtor's site
is commercial, so going live needs Pro (per seat, monthly). Previews and setup
can start on Hobby.
