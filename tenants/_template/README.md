# Realtor starter template

`pnpm new-realtor` copies this folder to `tenants/<slug>/` and fills it in.
Folders that start with `_` are never served as a site.

| File | What it holds | Who changes it |
|---|---|---|
| `config.ts` | setup, branding and legal text (validated by `pnpm check:realtor`) | operator |
| `seed/` | the first version of the realtor's content, imported once into the database (M3) | operator |
| `compliance.md` | the MLS's rules, as confirmed in writing | operator |
| `assets/` | logo and brand images | operator |

Day-to-day content (bio, team, pages, featured listings) is edited by the
realtor in `/admin` once M3 ships, not in these files.
