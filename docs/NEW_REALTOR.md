# Setting up a new realtor

One page, in order. On sample data the whole thing takes well under an hour;
live listings wait on the realtor's MLS approving a feed.

## 1. Create the realtor (5 minutes)

```sh
pnpm new-realtor
```

Answer the questions; pressing Enter keeps the default. It copies
`tenants/_template/` to `tenants/<slug>/`, writes `config.ts`, fills in the
seed content, adds the realtor's MLS env var names to `.env.example`, and runs
the checks. To skip the questions:

```sh
pnpm new-realtor --yes --name "Peak Realty" --city Ouray --state CO \
  --areas "Ouray, Ridgway" --theme modern --lng=-107.67 --lat=38.02
```

Then `pnpm dev` and open `http://<slug>.localhost:3000`.

## 2. Collect from the realtor

- [ ] Logo (SVG, dark and light), brand colors, any licensed fonts. Put the files in
      `tenants/<slug>/assets/` and set `logo` in config: `src` (header, light
      background), optional `onDark` (footer) and `lockup` (full logo with brokerage
      and affiliations, shown on the home page under the stats)
- [ ] Brokerage legal name and office address
- [ ] Main phone and public email; where leads should go
- [ ] Service areas
- [ ] Team names, titles and license numbers (`seed/team.json`)
- [ ] Photos they own the rights to (hero, areas, headshots)

Edit `tenants/<slug>/config.ts` and `seed/`, then run
`pnpm check:realtor <slug>` until it shows no problems. It prints what's still
left before launch.

## 3. MLS feed

- [ ] Ask the realtor's MLS for a RESO Web API feed for IDX display (replication)
- [ ] Get the IDX disclaimer and display rules in writing; record them in
      `tenants/<slug>/compliance.md` and set `idx.confirmedWithMls: true`
- [ ] Set `<PREFIX>_RESO_BASE_URL` and a token or OAuth client in the host's env
      (names are in `.env.example`)

## 4. Pick the deploy mode

- **Shared** (default): add the domain to `domains` in `config.ts`. One
  deployment serves every shared realtor.
- **Standalone:** a new Vercel project from this repo with
  `TENANT_DEFAULT=<slug>` and its own database. Updates still come from `main`.

## 5. Go live

- [ ] Add the domain in Vercel and point DNS at it ([DEPLOY.md](DEPLOY.md), step 5)
- [ ] Invite the realtor to `/admin` (M3)
- [ ] `pnpm check:realtor <slug>` shows nothing left before launch
