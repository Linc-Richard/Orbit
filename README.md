# ORBIT — Personal Life Management System

ORBIT is a calm, offline-first personal operating system for your days, habits, goals and money.
It runs entirely in the browser, keeps your data on your own device, installs like a native app on
Android (and desktop), and keeps working with no connection once it has been opened.

**Live app:** <https://orbit-7ybv81.freebuff.site>

---

## Features

| Area | What it does |
| --- | --- |
| **Overview** | Personal dashboard: today's focus, weekly performance, money snapshot, today's tasks, habit check-ins, goals in focus and a short coach summary. |
| **My Day** | Daily planning with priority, time blocks, completion and carry-over of unfinished tasks. |
| **Habits** | Streaks, 28-day history, monthly heat map and weekly check-in grid. |
| **Goals** | Long-term goals with milestones, progress, archiving and achievement tracking. |
| **Money** | Transactions, expense categories, monthly budgets, savings target, cash-flow and savings charts, spending breakdown and history. |
| **Progress** | Performance feedback: productivity and consistency charts, habit heat map, goal achievement and streak tables. |
| **Settings** | Themes, wallpaper, currency, notifications, install card, JSON backup/restore, CSV export and data reset. |

Also included: light/dark themes, ambient artwork with four wallpapers, keyboard- and touch-friendly
navigation, installable PWA, offline service worker, automatic update prompt, and reduced-motion support.

## Tech stack

- **React 19** + **TypeScript** (strict) with hash-based routing — no router dependency
- **Vite 8** for dev server and production build (Rolldown bundler)
- **Tailwind CSS v4** via `@tailwindcss/vite`
- **Recharts** for charts (loaded lazily with the Money and Progress pages)
- **lucide-react** for icons
- **Oxlint** for linting
- Self-hosted **Inter** and **Manrope** variable fonts (no third-party font requests)

No backend, no database, no accounts, no analytics, no tracking. Everything ships as static files.

## Getting started

Requirements: Node.js 20.19+ (or 22.12+) and npm.

```bash
git clone https://github.com/Linc-Richard/Orbit.git
cd Orbit
npm install
npm run dev        # http://127.0.0.1:5173
```

> The repository's default branch is `root`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR. |
| `npm run build` | Type-check, build `dist/`, then generate the precaching service worker. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Run Oxlint. |
| `npm run icons` | Regenerate the PNG app icons from the ORBIT mark. |

## Project structure

```
.
├── index.html                 # App shell, launch splash, theme bootstrap, PWA meta tags
├── public/
│   ├── manifest.webmanifest   # PWA manifest (name, icons, shortcuts, display)
│   ├── favicon.svg
│   ├── icons/                 # 192/512 + maskable icons + Apple touch icon
│   └── assets/fonts/          # Self-hosted Inter & Manrope woff2
├── scripts/
│   ├── generate-sw.mjs        # Builds dist/sw.js with a content-hashed cache version
│   └── make-icons.mjs         # Renders the PNG icons
├── src/
│   ├── App.tsx                # Providers, route table, lazy-loaded pages
│   ├── main.tsx               # Root render, PWA registration, splash hand-off
│   ├── index.css              # Design tokens, layout, motion, mobile tab bar
│   ├── components/            # Layout, UI kit, charts, PWA, wallpaper, brand, motion, toast
│   ├── lib/                   # Storage, exporters, routing, dates, PWA helpers, types
│   ├── pages/                 # Overview, MyDay, Habits, Goals, Money, Progress, Settings
│   └── store/                 # App data store and wallpaper store
├── worker.js                  # Static-asset worker used by the hosted deployment
└── sites.deploy.json          # Deployment manifest (entrypoint + dist assets + SPA fallback)
```

## Data and storage

Your workspace is local to the device and the browser profile you use.

- **Workspace data:** `localStorage` under the key `orbit:data:v1` (tasks, habits, goals, transactions,
  budgets, preferences). Normalized on load and rewritten on every change, so a refresh, a browser
  restart or an installed-app launch restores exactly what you last edited.
- **Wallpaper and theme:** the wallpaper selection is stored under `orbit:wallpaper:v1`, custom images in
  the `orbit-wallpaper` IndexedDB database; the theme lives in `orbit:data:v1` preferences and is applied
  before first paint to avoid a flash.
- **Sidebar state:** `orbit:sidebar:collapsed`.

There is no cloud sync and no account system, so each device keeps its own copy. To move or share data
between your phone and laptop, use **Settings → Data**:

- **Download backup** writes `orbit-backup-YYYYMMDD.json`.
- **Restore from backup** imports that file and replaces the workspace on that device.
- **Export transactions (CSV)** produces a spreadsheet-friendly copy of your money history.

The same screen warns you if the browser blocks storage or the quota is full, and ORBIT keeps running
in memory rather than losing your input.

## PWA and mobile

- Web app manifest with `standalone` display, maskable 192/512 icons, Apple touch icon and app shortcuts.
- A generated service worker precaches the shell, fonts, icons, images and every built chunk; navigations
  fall back to the cached shell when offline, and the app shows an update banner when a new version is ready.
- Mobile-first layout: single-column cards, a fixed bottom tab bar with safe-area padding, 44px+ touch
  targets, no horizontal page scroll (wide tables scroll inside their own container), and `viewport-fit=cover`
  for notched screens.
- Respects `prefers-reduced-motion` and `prefers-color-scheme`.
- Install prompt card in **Settings**, plus Chrome's own install prompt.

### Install on Android (Samsung / Chrome)

1. Open <https://orbit-7ybv81.freebuff.site> in **Chrome** (or Samsung Internet).
2. Tap the **Install app** banner, or the browser menu → **Install app / Add to Home screen**.
3. Launch ORBIT from the home-screen icon — it opens full screen, without browser chrome.
4. Open it once while online so the service worker can cache the app; after that it opens offline.

On iPhone: open the site in Safari → Share → **Add to Home Screen**.

## Deployment

The build is fully static, so any HTTPS static host works.

- **Current host:** Freebuff Sites (Cloudflare Workers + static assets) at
  <https://orbit-7ybv81.freebuff.site>. `sites.deploy.json` describes the entrypoint (`worker.js`),
  the asset directory (`dist`) and SPA fallback; `worker.js` simply serves `env.ASSETS`.
- **Cloudflare Pages alternative:** connect this GitHub repository, set build command `npm run build`
  and output directory `dist`. Not required — the app is already deployed.

Deployment steps for the current host: run `npm run build`, then publish the `dist` folder with the
manifest above. Never commit `dist/`, `node_modules/` or `.env` files; releases are always built from source.

## Performance notes

- Initial payload is small: React and the app shell load first; the chart library is split into a separate
  chunk requested only when Money or Progress opens.
- Fonts are two self-hosted `woff2` files (~76 KB total), loaded with `font-display: swap`.
- Wallpapers are compressed JPEGs (24–95 KB) and lazy-rendered as a fixed background layer.
- The service worker serves hashed assets cache-first, so repeat launches are effectively instant.

## License

Licensed under the [Apache License 2.0](./LICENSE).
