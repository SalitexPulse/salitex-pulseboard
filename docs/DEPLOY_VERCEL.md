# Deploying the Salitex Pulse portal on Vercel

**For:** Huzaifah (clicks) and whoever runs the deploy. Updated 3 Dec 2026. The build, sign-in, cookies and security headers are proven on a local production build; the deploy itself needs your Vercel login.

## How the pieces fit
```
iPhone / MacBook ──► Portal (this repo, Vercel) ──/api/*──► STL server (../Dashboard, Vercel + Postgres) ──► GTech · Shopify · Meta
```
- The portal **never** talks to GTech, Shopify or Meta. It only calls `/api/*`, which Vercel forwards to the STL server (same address for the browser, so sessions and Face ID work).
- Lovable keeps working in parallel: it publishes to its own address from the same GitHub repo. The repo's default build target is never changed; Vercel's is chosen by `npm run build:vercel`.

## 1 · Create the Vercel project (once, about 5 minutes)
1. vercel.com → **Add New… → Project** → import **`SalitexPulse/salitex-pulseboard`**.
   If the repo is not listed: Vercel → Settings → Git → install the Vercel GitHub app on the **SalitexPulse** organisation (owner: `mhuzaifahahmed`).
2. Project settings:

| Setting | Value |
|---|---|
| Framework Preset | **Other** |
| Root Directory | *(repo root)* |
| Install Command | leave default (a `bun.lock` exists, so Vercel uses Bun). If it fails, use `npm install --legacy-peer-deps` |
| **Build Command** | **`npm run build:vercel`** |
| Output Directory | *(leave empty: the build writes `.vercel/output`, which Vercel uses automatically)* |
| Node.js version | 22.x |

3. **Environment variables** (Production, and Preview if you want previews to work):

| Name | Value | When |
|---|---|---|
| `STL_API_URL` | the STL server's address, e.g. `https://salitex-pulse-api.vercel.app` (no slash at the end) | **required**: without it `/api/*` is not forwarded, nobody can sign in and the portal shows nothing |

Do **not** set `NITRO_PRESET` in Vercel: `npm run build:vercel` sets it itself.
4. **Deploy.** Every push to `main` then deploys both Vercel and Lovable.

## 2 · Domain and Face ID
- Add the final address under Project → Domains (e.g. `pulse.salitex.com` or a `…vercel.app` name). **Choose it before Basit sets up Face ID.** Face ID keys belong to one address; if it changes he sets it up again (his PIN keeps working).
- On the STL server (`../Dashboard`) set `WEBAUTHN_RP_ID` = that address without `https://`, and `WEBAUTHN_ORIGIN` = `https://` + that address. See `../Dashboard/DEPLOY.md`.
- Preview deployments have different addresses, so test Face ID only on the real domain.

## 3 · Check it after the first deploy (takes 3 minutes)
- [ ] The portal opens; sign in with a PIN (the PINs you chose when the logins were created on the server; the screen never shows a PIN).
- [ ] Not signed in: `/api/ecom/daily-report` answers **401**, and the page source contains no sales numbers.
- [ ] Wrong PIN shows "tries left"; five wrong PINs lock it (15 minutes).
- [ ] `/sw.js` opens as text (not the app) and `/manifest.webmanifest` opens.
- [ ] With `STL_API_URL` set: `/api/health` shows `{"ok":true,…}` (that is the STL server answering through the portal).
- [ ] iPhone Safari → Share → **Add to Home Screen**. Open it once online, then switch on airplane mode and open it again: the app must open with the "Offline · numbers from …" note.
- [ ] Face ID: after signing in with the PIN, accept "Open with Face ID next time?" (works only once the STL server has its Face ID address set).

## 4 · What is done and what is not (honest list)
**Done (Round 4):** sign-in, PIN lock, PIN change and Face ID run on the STL server (the browser holds no PIN and no token: the session is an HttpOnly cookie); Rasheed's daily report is stored in the server's database and sent only after sign-in (it is not part of the downloaded code: `npm run check:clean` proves it); security headers on every response (`scripts/security-headers.mjs`); keyboard sign-in; live sign-in background.

**Still sample data (labelled SAMPLE on screen):** Fulfilment, Complaints, campaign ROAS, the best-seller watch and Basit's saved targets (those are kept in his browser for now). They move to the server as Shopify, Meta, GTech and PostEx are connected, one source at a time.

**Needs a person:** the daily report is loaded with `../Dashboard/scripts/load-report.js` until the server builds it by itself from Shopify and Meta.

## 5 · If something goes wrong
- **Build fails with "precached files missing"**: `scripts/check-sw.mjs` found a file the offline worker expects but the build did not produce. Re-run locally with `npm run build:vercel`; the message lists the files.
- **Install fails**: set Install Command to `npm install --legacy-peer-deps`.
- **`/api` returns the app's 404 page**: `STL_API_URL` is not set for that environment, or has a slash at the end.
- **Lovable's own publish broke**: it should not (the default is untouched); do not add `NITRO_PRESET` to the repo or to Lovable.
