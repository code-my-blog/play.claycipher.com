# play.claycipher.com — ClayCipher Games Hub

Home of **ClayCipher** interactive web & mobile games — launching with **AstroBubby**, a free, open-play K-12 Math, Science, Physics, Chemistry, Biology, and English game built on an aggregated Indian syllabus engine (**CBSE / NCERT / AISSE**, **ICSE / ISC**, and **Telangana State — TS SCERT / TS SSC / TSBIE**).

## Featured Game: AstroBubby
- **100% Open Play:** Zero gems, zero coin purchases, zero locked chapters. Anyone can jump into any Class (1–12), lab, planet level, or boss anytime.
- **3 Switchable Gameplay Modes:**
  1. **Lab Deck** — Chemistry Equation Balancer, Physics Force Thruster, Indian Rupee (`₹`) Market, English Sentence Forge
  2. **Orbit Sprint** — All-open chapter stepping-stone map + Random Mix practice with KaTeX equations and step-by-step explanations
  3. **Star Bridge** — 2D illustrated AstroBubby vs. Guardian puzzle battles
- **3 Switchable Visual Themes:** Cosmic, Toybox, and Pixel.
- **Optional Save Progress Accounts:** Built-in Vercel + Neon Postgres `/api/auth` & `/api/progress` routes (with automatic offline/local fallback when `DATABASE_URL` is unset).

## Growing `play.claycipher.com` Into a Multi-Game Hub
Today `play.claycipher.com` launches straight into **AstroBubby** with zero friction. When adding Game #2+, add each game under `src/games/<game-id>/` and switch `/` to a ClayCipher Games Hub launcher while keeping `/astrobubby` and shared `/api/*` + Neon Postgres accounts unified across all games.

## Deploy to Vercel + Squarespace (`play.claycipher.com`)

1. Import `code-my-blog/play.claycipher.com` in **Vercel → Add New Project** (Framework: `Vite`, Build: `npm run build`, Output: `dist`).
2. *(Optional for Cloud Save Accounts)* Add `DATABASE_URL` (Neon pooled Postgres URL) and `SESSION_SECRET` (random 64-char hex) in **Vercel → Settings → Environment Variables**. Tables auto-create on first request (schema also in `db/schema.sql`).
3. In **Vercel → Project Settings → Domains**, add `play.claycipher.com`.
4. In **Squarespace → Domains → `claycipher.com` → DNS Settings**, add:
   - **Type:** `CNAME`
   - **Host:** `play`
   - **Data:** `cname.vercel-dns.com`

## Local Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Packaging AstroBubby for Android & iPhone (Capacitor)

```bash
npm run build
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Google Play .aab
npx cap open ios       # Apple App Store .ipa (macOS + Xcode)
```
