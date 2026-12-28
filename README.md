# FOREMAN ($FOREMAN)

**Every coin gets a mine.** Paste a contract address and the coin gets its own browser mine. Holders mine it and share a pot the dev fills with creator fees.

- `web/` the site (static, Vercel Root Directory = `web`). `config.js` holds the CA and X link.
- `engine/schema.sql` rules in Postgres: tasks, proof checks, rounds, limits.
- `engine/api.mjs`, `engine/index.ts` Supabase function: wallet login, holder checks via Helius, settlement.
- `engine/miner.c` the SHA-256 miner, built to WebAssembly.
- `art/` the 3D world (Blender script), `brand/` the X graphics.
- `test/` `node test/server.mjs` runs the cheating tests against a real Postgres.

At launch: set `ca` and `x` in `web/config.js`, and `foreman_mint` in `fm.config`.
