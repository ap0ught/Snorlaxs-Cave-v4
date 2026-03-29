# Snorlax's Cave — Full Technical Documentation

> AI-generated documentation covering every file in the repository.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Server (`index.js`)](#server-indexjs)
4. [Package Configuration (`package.json`)](#package-configuration-packagejson)
5. [Deployment Files](#deployment-files)
   - [render.yaml](#renderyaml)
   - [vercel.json](#verceljson)
6. [Service Worker (`static/sw.js`)](#service-worker-staticswjs)
7. [HTML Pages (`static/`)](#html-pages-static)
   - [index.html — Home](#indexhtml--home)
   - [games.html — Games](#gameshtml--games)
   - [apps.html — Apps](#appshtml--apps)
   - [about.html — About](#abouthtml--about)
   - [settings.html — Settings](#settingshtml--settings)
   - [changelog.html — Changelog](#changeloghtml--changelog)
   - [agloader.html — Proxy Dashboard](#agloaderhtml--proxy-dashboard)
   - [loader.html — Legacy Proxy Loader](#loaderhtml--legacy-proxy-loader)
   - [loading.html — Loading Screen](#loadinghtml--loading-screen)
   - [mobile.html — Mobile Home](#mobilehtml--mobile-home)
   - [mobileapps.html — Mobile Apps](#mobileappshtml--mobile-apps)
   - [mobilegames.html — Mobile Games](#mobilegameshtml--mobile-games)
   - [404.html — Not Found](#404html--not-found)
   - [test.html — Test Page](#testhtml--test-page)
   - [people-secrets/](#people-secrets)
8. [Client-Side JavaScript (`static/assets/js/`)](#client-side-javascript-staticassetsjs)
   - [functions.js](#functionsjs)
   - [agloader.js](#agloaderjs)
   - [index.js](#indexjs-client)
   - [loader.js](#loaderjs)
   - [ubar.js](#ubarjs)
9. [Stylesheets (`static/assets/css/`)](#stylesheets-staticassetscss)
10. [Images (`static/assets/img/`)](#images-staticassetsimg)
11. [Proxy Stack Deep Dive](#proxy-stack-deep-dive)
12. [Data Flow](#data-flow)
13. [localStorage Keys Reference](#localstorage-keys-reference)
14. [Keyboard Shortcuts](#keyboard-shortcuts)

---

## Project Overview

**Snorlax's Cave v4** is a self-hosted web proxy and unblocked entertainment platform. It allows users to browse the internet through a proxy and access a curated collection of 200+ unblocked games and web applications — all from a single, polished interface.

The project is written in Node.js (server) and vanilla HTML/CSS/JavaScript (client), with no frontend build step required.

---

## Architecture

```
Browser
  │
  ├─ HTTP requests ──────────────────► Fastify (index.js)
  │                                          │
  │                                          ├─ /             → static/index.html
  │                                          ├─ /math         → static/games.html
  │                                          ├─ /english      → static/apps.html
  │                                          ├─ /about        → static/about.html
  │                                          ├─ /settings     → static/settings.html
  │                                          ├─ /changelog    → static/changelog.html
  │                                          ├─ /dashboard    → static/agloader.html
  │                                          ├─ /portal       → static/loader.html
  │                                          ├─ /scram/*      → scramjetPath (npm pkg)
  │                                          ├─ /epoxy/*      → epoxyPath (npm pkg)
  │                                          ├─ /baremux/*    → baremuxPath (npm pkg)
  │                                          └─ /<secret>     → static/people-secrets/
  │
  └─ WebSocket upgrade (/wisp/) ─────► Wisp server (index.js)
                                              │
                                       TCP/UDP tunnel to
                                       target website
```

### Proxy Request Flow (Scramjet)

```
User types URL in search bar
        │
        ▼
index.html / agloader.html (JS)
  - Stores URL in localStorage
  - Redirects to /dashboard
        │
        ▼
agloader.html
  - ScramjetController.init() registers service worker (sw.js)
  - BareMuxConnection sets transport → /epoxy/index.mjs + Wisp URL
  - scramjet.createFrame() creates a proxied iframe
  - frame.go(url) navigates the frame
        │
        ▼
sw.js (Service Worker)
  - Intercepts all fetch() calls from the proxied frame
  - scramjet.route(event) checks if request is proxied
  - scramjet.fetch(event) rewrites & proxies the request
        │
        ▼
Epoxy Transport (WASM)
  - Opens a WebSocket to /wisp/ on the server
  - Multiplexes TCP streams over the WebSocket
        │
        ▼
Wisp Server (index.js)
  - Handles WebSocket upgrades at /wisp/
  - Tunnels TCP connections to the target host
        │
        ▼
Target Website (e.g. youtube.com)
```

---

## Server (`index.js`)

**Location:** `index.js`  
**Type:** ES Module (`"type": "module"` in package.json)  
**Runtime:** Node.js ≥ 20

### Purpose

The main entry point that bootstraps the entire application. It:

1. Loads environment variables from `.env` via `dotenv`.
2. Configures the Wisp WebSocket proxy server (disables UDP, sets DNS, blocks `example.com`).
3. Creates a Fastify HTTP server with a custom `serverFactory` that:
   - Adds required CORS headers (`COOP: same-origin`, `COEP: require-corp`) to every response — these are **required** for SharedArrayBuffer used by Scramjet's WASM engine.
   - Routes WebSocket upgrade requests ending in `/wisp/` to the Wisp handler.
4. Registers four static file route handlers:
   - **Root** → `./static/` (all HTML, CSS, JS, images)
   - **`/scram/`** → Scramjet npm package files (proxy engine scripts)
   - **`/epoxy/`** → Epoxy transport files (WASM transport layer)
   - **`/baremux/`** → Bare-mux files (transport multiplexer worker)
5. Defines friendly route aliases (e.g. `/math` → `games.html`).
6. Registers hidden team member secret pages.
7. Serves `404.html` for unmatched routes.
8. Starts listening on `process.env.PORT` (default `8080`).
9. Handles `SIGINT`/`SIGTERM` for graceful shutdown.

### Key Configuration

| Setting | Value | Reason |
|---------|-------|--------|
| `allow_udp_streams` | `false` | UDP is disabled for security |
| `hostname_blacklist` | `/example\.com/` | Blocks test/demo domain |
| `dns_servers` | `["1.1.1.3", "1.0.0.3"]` | Cloudflare family-safe DNS |
| `Cross-Origin-Opener-Policy` | `same-origin` | Required for SharedArrayBuffer |
| `Cross-Origin-Embedder-Policy` | `require-corp` | Required for SharedArrayBuffer |

### Routes

| Method | Path | Handler |
|--------|------|---------|
| GET | `/check-domain` | Returns `"OK"` (health check) |
| GET | `/math` | Sends `games.html` |
| GET | `/english` | Sends `apps.html` |
| GET | `/about` | Sends `about.html` |
| GET | `/settings` | Sends `settings.html` |
| GET | `/changelog` | Sends `changelog.html` |
| GET | `/portal` | Sends `loader.html` |
| GET | `/dashboard` | Sends `agloader.html` |
| GET | `/:secret` | Sends `people-secrets/<secret>.html` for known secrets |
| `*` | `*` | Sends `404.html` with status 404 |

---

## Package Configuration (`package.json`)

| Field | Value |
|-------|-------|
| `name` | `snorlaxcave` |
| `version` | `1.0.0` |
| `type` | `module` (ESM) |
| `engines.node` | `>=20.0.0` |
| `engines.npm` | `>=7.0.0` |
| `scripts.start` | `node index.js` |
| `license` | `GPL-3.0-or-later` |

### Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@fastify/static` | `^8.2.0` | Serves static files from directories |
| `@mercuryworkshop/bare-mux` | `^2.1.7` | Transport multiplexer for the proxy client |
| `@mercuryworkshop/epoxy-transport` | `^2.1.28` | WASM-based TCP/WebSocket transport |
| `@mercuryworkshop/scramjet` | `latest` (GitHub tarball) | Client-side URL rewriting proxy engine |
| `@mercuryworkshop/wisp-js` | `^0.3.3` | WebSocket multiplexing protocol server |
| `dotenv` | `^16.4.7` | Loads `.env` into `process.env` |
| `fastify` | `^5.4.0` | Fast and low-overhead HTTP server framework |
| `ws` | `^8.18.3` | WebSocket library (peer dependency for Wisp) |

### Dev Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `eslint` | `^9.17.0` | JavaScript linter |
| `prettier` | `^3.4.2` | Code formatter |

---

## Deployment Files

### `render.yaml`

Configures deployment on [Render](https://render.com).

```yaml
services:
  - type: web       # A web-facing service (has an HTTP endpoint)
    name: edu       # Service name shown in Render dashboard
    env: docker     # Use Docker for the build environment
    plan: free      # Use the free tier
```

Render will use the `Dockerfile` (if present) or auto-detect a Node.js app and run `npm start`.

### `vercel.json`

Configures deployment on [Vercel](https://vercel.com).

```json
{
  "version": 2,
  "builds": [
    { "src": "./index.js", "use": "@vercel/node" }
  ],
  "routes": [
    { "src": "/(.*)", "dest": "/" }
  ]
}
```

- **`@vercel/node`** wraps `index.js` as a Vercel serverless function.
- All routes (`/(.*)`) are forwarded to the root handler so Fastify can handle routing.

---

## Service Worker (`static/sw.js`)

**Location:** `static/sw.js`  
**Scope:** Registered at the root (`/`), so it intercepts all same-origin fetch events.

### Purpose

The Scramjet service worker intercepts every `fetch` event from the browser. When a request originates from within the proxied Scramjet frame, the worker rewrites the URL and fetches it via the Epoxy/Wisp transport stack. Requests that are not part of the proxy pass through to the network normally.

### Code Walkthrough

```js
importScripts('/scram/scramjet.all.js');

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

async function handleRequest(event) {
    await scramjet.loadConfig();         // Load Scramjet configuration
    if (scramjet.route(event)) {         // Check if request should be proxied
        return scramjet.fetch(event);    // Proxy the request through Scramjet
    }
    return fetch(event.request);         // Pass non-proxied requests through
}

self.addEventListener('fetch', (event) => {
    event.respondWith(handleRequest(event));
});
```

### Registration

The service worker is registered from `index.html` and `agloader.html`:

```js
await navigator.serviceWorker.register("./sw.js");
```

It must be registered from the root path so its scope covers the entire origin.

---

## HTML Pages (`static/`)

### `index.html` — Home

**Route:** `/`

The main landing page. Features:

- **Navigation bar** linking to Home, Games, Apps, About, Settings.
- **Proxy search bar** — the user enters a URL or search query; the form handler stores it in `localStorage.agUrl` and redirects to `/dashboard`.
- **Scramjet initialisation** — loads `scramjet.all.js` and `baremux/index.js`, creates a `ScramjetController`, calls `.init()` to prepare the service worker scope.
- **Transport setup** — when the form is submitted, sets the Bare-mux transport to Epoxy pointing at the Wisp server (`ws(s)://<host>/wisp/`).
- **Mobile redirect** — detects mobile user agents and redirects to `mobile.html`.
- **About:blank auto-cloaking** — on load, opens the site inside an about:blank iframe tab if popups are allowed.
- **Customisation scripts** — loads and applies stored `backgroundImage`, `tabName`, `tabIcon`, and listens for the panic key.
- **Keyboard shortcuts** — `~` clears localStorage, `` ` `` clears cookies.

### `games.html` — Games

**Route:** `/math`

Displays the full catalogue of unblocked games. Each game is presented as a card with an icon image and title. Clicking a card calls `apps(url, name)` (from `functions.js`) which stores the URL and redirects to `/dashboard`.

### `apps.html` — Apps

**Route:** `/english`

Displays the catalogue of unblocked web applications (e.g. YouTube, Discord, Spotify, Reddit, Roblox). Same card layout as `games.html`.

### `about.html` — About

**Route:** `/about`

Provides information about the project:
- Description of Snorlax's Cave.
- Community links (GitHub, Discord, Patreon).
- Team member profiles with avatars: Snorlax, Derpman, Xineese.
- Link to the changelog page.

### `settings.html` — Settings

**Route:** `/settings`

Allows users to personalise their experience. Settings panels:

| Setting | Description |
|---------|-------------|
| **Tab Name** | Change the browser tab title. Persisted in `localStorage.tabName`. |
| **Background (URL)** | Set a background image by pasting a URL. Persisted in `localStorage.backgroundImage`. |
| **About:Blank** | Cloak the page inside an about:blank tab. |
| **Upload from File** | Upload a local image as the background. Stored as a Data URL in `localStorage.backgroundImage`. |
| **Panic Key** | Set a single key that instantly redirects to a specified URL. Stored in `localStorage.panicKey` and `localStorage.panicUrl`. |
| **Change Tab Icon** | Change the browser tab favicon by URL. Stored in `localStorage.iconUrl`. |

First-time visitors see a tips alert explaining the `~` and `` ` `` shortcuts.

### `changelog.html` — Changelog

**Route:** `/changelog`

Displays the version history of Snorlax's Cave, listing changes and additions for each release.

### `agloader.html` — Proxy Dashboard

**Route:** `/dashboard`

The primary proxy viewer. This is where proxied pages are actually displayed.

**Structure:**
- **URL bar** (`#urlBar`) — contains a search input, and buttons for: fullscreen, open-in-about-blank, hide bar, reload, forward, back, exit, and DevTools.
- **Proxy container** (`#proxy-container`) — a `div` into which the Scramjet frame (iframe) is injected dynamically.

**Initialisation sequence:**
1. Loads Scramjet scripts (`/scram/scramjet.all.js`) and Bare-mux (`/baremux/index.js`).
2. Creates a `ScramjetController` with paths to all required Scramjet files (WASM, sync, all bundles).
3. Calls `scramjet.init()`.
4. Registers the service worker (`sw.js`).
5. Sets the Bare-mux transport to Epoxy + Wisp URL.
6. Creates a Scramjet frame, appends it to `#proxy-container`, and navigates it to `localStorage.agUrl`.
7. Exposes `window.currentFrame` for use by `agloader.js`.

The URL bar search input allows navigating to new URLs while staying in the dashboard.

### `loader.html` — Legacy Proxy Loader

**Route:** `/portal`

An older proxy interface retained for compatibility. Uses the legacy Ultraviolet proxy API via `loader.js`. Users who have bookmarked `/portal` can still access the proxy through this page.

### `loading.html` — Loading Screen

Displayed as the initial `src` of the proxy iframe while the dashboard is initialising. Shows a loading animation or message to indicate that the proxy is starting up.

### `mobile.html` — Mobile Home

A mobile-optimised version of the home page. Users on mobile/tablet devices are automatically redirected here from `index.html`. Contains the same proxy search functionality adapted for touch interfaces.

### `mobileapps.html` — Mobile Apps

Mobile-optimised version of the apps catalogue page.

### `mobilegames.html` — Mobile Games

Mobile-optimised version of the games catalogue page.

### `404.html` — Not Found

The custom error page returned by Fastify's `setNotFoundHandler` for any URL that doesn't match a registered route. Displays a user-friendly "page not found" message with a link back to the home page.

### `test.html` — Test Page

An unlisted development page used internally to test features, styles, or components during development. Not linked from the main navigation.

### `people-secrets/`

Hidden pages accessible by navigating directly to `/<name>`. Each page is a personalised profile or fun page for a team member.

| Route | File |
|-------|------|
| `/snorlax` | `people-secrets/snorlax.html` |
| `/burb` | `people-secrets/burb.html` |
| `/derpman` | `people-secrets/derpman.html` |
| `/bigfoot` | `people-secrets/bigfoot.html` |
| `/tlochsta` | `people-secrets/tlochsta.html` *(file may not exist)* |
| `/fowntain` | `people-secrets/fowntain.html` *(file may not exist)* |
| `/cats` | `people-secrets/cats.html` *(file may not exist)* |

---

## Client-Side JavaScript (`static/assets/js/`)

### `functions.js`

**Loaded by:** All pages (via `<script src="/assets/js/functions.js">`)

A shared utility library. All functions are globally scoped so HTML `onclick` attributes can call them directly.

#### Functions

| Function | Signature | Description |
|----------|-----------|-------------|
| `apps` | `(url: string, ag: string) => void` | Stores the app identifier and URL in localStorage then navigates to `/dashboard`. |
| `openLink` | `(url: string) => void` | Stores a URL in `localStorage.agUrl` and navigates to `/dashboard`. |
| `send` | `(url: string) => void` | Navigates to a relative path on the current origin. |
| `ourDiscord` | `() => void` | Opens the Discord invite link. |
| `patreon` | `() => void` | Opens the Patreon page. |
| `email` | `() => void` | Navigates to the contact email. |
| `ourgithub` | `() => void` | Opens the GitHub organisation page. |
| `bgChange` | `(color: string) => void` | Stores a colour in localStorage and reloads so background scripts pick it up. |
| `setImageBackground` | `() => void` | Reads `#imageUrl` input, stores URL in localStorage, reloads. |
| `setName` | `() => void` | Reads `#name` input, updates `document.title`, persists to `localStorage.tabName`. |
| `cloak` | `() => void` | Opens the current page in an about:blank tab via iframe and closes the original. |

---

### `agloader.js`

**Loaded by:** `agloader.html`

Controls the URL navigation bar rendered at the top of the proxy dashboard.

#### Module-level Variables

| Variable | Type | Description |
|----------|------|-------------|
| `urlBar` | `HTMLElement\|null` | Reference to the `#urlBar` element. |
| `siteUrl` | `HTMLIFrameElement\|null` | Reference to the iframe inside `#proxy-container`. |
| `searchInput` | `HTMLInputElement\|null` | The address bar input element. |

#### Functions

| Function | Description |
|----------|-------------|
| `isUrl(val)` | Returns `true` if the string looks like a URL (has protocol or a dot). |
| `openWindow()` | Opens the active Scramjet frame's URL in a new about:blank tab. |
| `toggleFs()` | Requests or exits fullscreen on `#proxy-container`. |
| `hideBar()` | Hides the URL bar and expands the proxy container to fill the viewport. |
| `reload()` | Reloads the page inside the Scramjet frame. |
| `forward()` | Calls `history.go(1)` in the Scramjet frame. |
| `back()` | Calls `history.go(-1)` in the Scramjet frame. |
| `exit()` | Clears `localStorage.agUrl` and redirects to `/`. |
| `devTools()` | Injects or removes Eruda DevTools in the proxied frame's document. |

---

### `index.js` (client)

**Loaded by:** Pages with a simple proxy search form.

A minimal form handler that normalises user input and redirects to the proxy dashboard. Not to be confused with the server-side `index.js` at the root.

#### Logic

1. Selects the `<form>` and `<input>` elements.
2. On `submit`, reads and trims the input value.
3. If the value looks like a domain (has a dot but no protocol), prepends `http://`.
4. If the value has no dot, wraps it in a Google search URL.
5. Stores the resolved URL in `localStorage.agUrl`.
6. Navigates to `/dashboard`.

---

### `loader.js`

**Loaded by:** `loader.html` (legacy proxy interface)

Controls the URL navigation bar and proxy iframe for the legacy Ultraviolet-based proxy view.

> ⚠️ **Deprecated.** This file uses `Ultraviolet.codec.xor` which is part of the legacy Ultraviolet proxy. The current proxy uses Scramjet. This file is kept for compatibility with the `/portal` route.

#### Module-level Variables

| Variable | Type | Description |
|----------|------|-------------|
| `urlBar` | `HTMLElement\|null` | The top navigation bar. |
| `siteUrl` | `HTMLIFrameElement\|null` | The proxy iframe (`#siteurl`). |
| `urlInput` | `HTMLInputElement\|null` | The URL address input (`#urlInput`). |
| `encodedUrl` | `string\|null` | XOR-encoded URL from localStorage. |
| `devToolsLoaded` | `boolean` | Tracks whether Eruda is active. |

#### Functions

| Function | Description |
|----------|-------------|
| `handleLoadEvent()` | On iframe `load`, decodes the current URL and updates the address bar. |
| `handleSrcChangeEvent()` | On custom `srcchange` event, decodes and updates the address bar. |
| `updateIframeUrl()` | Reads the address input, normalises the URL, XOR-encodes it, and sets `iframe.src`. |
| `handleEnterKeyPress(event)` | Calls `updateIframeUrl()` when Enter is pressed in the address input. |
| `getUrlDecodedPart(url)` | Splits an Ultraviolet service URL and XOR-decodes the encoded portion. |
| `isSearchQuery(val)` | Returns `true` if the input should be treated as a search query. |
| `devTools()` | Toggles Eruda DevTools inside the proxied iframe. |
| `openWindow()` | Opens the current proxied page in a new about:blank iframe tab. |
| `toggleFs()` | Toggles fullscreen on the proxy iframe. |
| `hideBar()` | Hides the URL bar and expands the iframe to fill the viewport. |
| `reload()` | Reloads the proxied page. |
| `forward()` | Navigates forward in the iframe's history. |
| `back()` | Navigates back in the iframe's history. |
| `exit()` | Redirects to the home page. |

---

### `ubar.js`

**Loaded by:** `agloader.html` (via `<script src="/assets/js/ubar.js">`)

Currently an empty placeholder. Reserved for future URL-bar logic that may be extracted from `agloader.html`'s inline scripts.

---

## Stylesheets (`static/assets/css/`)

| File | Used By | Description |
|------|---------|-------------|
| `style.css` | All pages | Global base styles: CSS variables, typography (Montserrat), navigation bar, buttons (`sbtn`), setting cards, shared layout. |
| `index.css` | `index.html` | Home page layout: proxy search form centering, hero section, footer version badge. |
| `apps.css` | `apps.html`, `mobileapps.html` | App/game card grid layout, card hover effects, icon sizing. |
| `settings.css` | `settings.html` | Settings panel flexbox layout, individual setting card sizing. |
| `about.css` | `about.html` | About section layout, developer card grid, community button group. |
| `changelog.css` | `changelog.html` | Changelog entry list styles, version badge formatting. |
| `mobile.css` | `mobile.html`, `mobilegames.html`, `mobileapps.html` | Touch-optimised layout overrides, larger tap targets. |
| `ubar.css` | `agloader.html` | Proxy dashboard URL bar: fixed top bar positioning, button icon sizing, search input styles. |
| `animations.css` | All pages | CSS keyframe animations used by the `data-m` attribute system (e.g. `bounce-down` entrance animation). |
| `scrollbar.css` | All pages | Custom scrollbar appearance using `::-webkit-scrollbar` and the standard `scrollbar-*` properties. |
| `agmoblie.css` | `agloader.html` | Responsive overrides for the proxy dashboard on small screens. |

---

## Images (`static/assets/img/`)

The `img/` directory contains all visual assets used by the site:

| Category | Files |
|----------|-------|
| **Logos & icons** | `newlogo.png`, `icon.png`, `mob.png` |
| **Backgrounds** | `snorlax_background.jpg`, `bluebg.png`, `greenbg.png`, `redbg.png`, `violetbg.png`, `yellowbg.png`, `mbg.png`, `emerald.png`, `platinum.png`, `black.png`, `neon.png` |
| **Team avatars** | `icon.png` (Snorlax), `derpman.png` (Derpman), `github.png` (Xineese), `burb.png` (Burb) |
| **Game icons** | `slope.png`, `1v1lol.png`, `krunker.png`, `geodash.png`, `cookie.png`, `minecraft.png`, etc. |
| **App icons** | `youtube.png`, `discord.jpg`, `spotify.png`, `reddit.png`, `roblox.png`, `tiktok.png`, etc. |
| **UI** | `loading.png`, `noimg.png`, `noimg2.png`, `random_game.png`, `add_app.jpeg` |
| **GIF** | `cheerful-coco-bird.gif` |

---

## Proxy Stack Deep Dive

### Why these components?

| Problem | Solution |
|---------|----------|
| Browsers block cross-origin requests | Scramjet rewrites all URLs inside the proxied page so they pass through the proxy |
| HTTP/HTTPS to target site | Epoxy transport opens TCP connections over WebSocket using WASM |
| WebSocket to TCP translation | Wisp server on the Node.js side multiplexes TCP streams over a single WebSocket |
| Transport abstraction | Bare-mux allows swapping transports (Epoxy, Bare, etc.) without changing Scramjet |

### COEP/COOP Headers

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

These headers enable `SharedArrayBuffer`, which is required by Scramjet's WASM engine for high-performance URL rewriting. Without them, the proxy would fall back to a slower JavaScript-only implementation.

### Wisp Server Configuration

- **`allow_udp_streams: false`** — UDP is disabled. Only TCP connections are permitted, which covers HTTP, HTTPS, and WebSocket traffic.
- **`hostname_blacklist: [/example\.com/]`** — Prevents connections to `example.com` (used in specifications/tests).
- **`dns_servers: ["1.1.1.3", "1.0.0.3"]`** — Uses Cloudflare's family-safe DNS (blocks malware and adult content at the DNS level).

---

## Data Flow

### Opening a Game or App

```
User clicks game card on games.html
    │
    ▼
apps('game.example.com', 'GameName') in functions.js
    ├── localStorage.setItem('currentAg', 'GameName')
    ├── localStorage.setItem('agUrl', 'https://game.example.com')
    └── location.href = '/dashboard'
    │
    ▼
Server serves agloader.html at GET /dashboard
    │
    ▼
agloader.html inline script
    ├── ScramjetController.init()  ← registers sw.js service worker
    ├── BareMuxConnection.setTransport('/epoxy/index.mjs', [{wisp: wss://host/wisp/}])
    ├── scramjet.createFrame()     ← creates proxied iframe
    └── frame.go(localStorage.agUrl)
    │
    ▼
sw.js (Service Worker) intercepts all fetch events
    └── scramjet.fetch(event)      ← rewrites URLs, proxies requests
    │
    ▼
Epoxy WASM transport
    └── Opens WebSocket to /wisp/
    │
    ▼
Wisp server (index.js) tunnels TCP to game.example.com
```

### Settings Persistence

All user settings are stored in `localStorage` and read back on every page load:

```
User changes setting → JavaScript writes to localStorage
    ↓
Page loads → JavaScript reads from localStorage → Applies setting
```

---

## localStorage Keys Reference

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `agUrl` | `string` | `null` | The URL to load in the proxy dashboard |
| `currentAg` | `string` | `null` | Identifier of the currently active app/game |
| `backgroundImage` | `string` | `null` | URL or Data URL of the custom background image |
| `tabName` | `string` | `null` | Custom browser tab title |
| `iconUrl` | `string` | `null` | Custom browser tab favicon URL |
| `panicKey` | `string` | `null` | The single key character that triggers panic redirect |
| `panicUrl` | `string` | `null` | The URL to redirect to when the panic key is pressed |
| `pinnedLinks` | `string` | `null` | Serialised HTML of pinned app links |
| `firstVisit` | `boolean` | `null` | Flag to track whether the first-visit tips alert has been shown |
| `encodedUrl` | `string` | `null` | XOR-encoded URL used by the legacy Ultraviolet loader |

---

## Keyboard Shortcuts

These shortcuts work on any page (injected via inline `<script>` tags):

| Key | Action |
|-----|--------|
| `~` (tilde) | Clears all localStorage data (resets all settings) |
| `` ` `` (backtick) | Clears all cookies |
| *Panic key* | Instantly redirects to the configured panic URL (configurable in Settings) |
