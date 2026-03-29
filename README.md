<div align="center">

# 🦔 Snorlax's Cave

**Snorlax's Cave v4** is an unblocked web proxy and entertainment site offering hundreds of games and apps, powered by the [Scramjet](https://github.com/MercuryWorkshop/scramjet) proxy engine.

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green)](https://nodejs.org/)

</div>

---

## 📖 Overview

Snorlax's Cave is a self-hosted, privacy-respecting web proxy that allows users to browse the internet and play games through a simple, polished interface. It is built on top of [Fastify](https://fastify.dev/), uses [Scramjet](https://github.com/MercuryWorkshop/scramjet) for client-side URL rewriting, [Bare-mux](https://github.com/MercuryWorkshop/bare-mux) for transport multiplexing, [Epoxy](https://github.com/MercuryWorkshop/epoxy-transport) for WebSocket-to-TCP bridging, and [Wisp](https://github.com/MercuryWorkshop/wisp-js) for efficient WebSocket multiplexing.

## ✨ Features

- 200+ unblocked games and apps
- Built-in web proxy (Scramjet-powered)
- Customizable tab name, icon, and background image
- Panic key — press a configurable key to instantly redirect to a safe page
- About:Blank cloaking
- Mobile-responsive pages
- Keyboard shortcuts (`~` clears settings, `` ` `` clears cookies)

---

## 🗂️ File & Directory Structure

### Root Files

| File | Purpose |
|------|---------|
| `index.js` | **Main server entry point.** Starts the Fastify HTTP server, registers static file routes for Scramjet, Epoxy, and Bare-mux, sets up the Wisp WebSocket proxy, defines all page routes, and handles graceful shutdown. |
| `package.json` | Node.js package manifest — lists all runtime dependencies (Fastify, Scramjet, Bare-mux, Epoxy, Wisp, dotenv) and dev dependencies (ESLint, Prettier). |
| `render.yaml` | Deployment configuration for [Render](https://render.com). Defines the service type (`web`), environment (`docker`), and plan (`free`). |
| `vercel.json` | Deployment configuration for [Vercel](https://vercel.com). Wraps `index.js` with `@vercel/node` and routes all requests through the root handler. |
| `.gitignore` | Tells Git to ignore `node_modules/` and `package-lock.json`. |
| `LICENSE` | GNU General Public License v3.0. |
| `images.jpg` | Repository preview/banner image. |

### `static/` — Frontend Web Pages

All HTML pages are served as static files. The server maps friendly URL paths to these files.

| File | Route | Purpose |
|------|-------|---------|
| `index.html` | `/` | **Home page.** Contains the proxy search bar, auto-cloaking logic, and initialises the Scramjet controller and Bare-mux transport. Redirects mobile users to `mobile.html`. |
| `games.html` | `/math` | **Games page.** Lists all available unblocked games with icons and links. |
| `apps.html` | `/english` | **Apps page.** Lists all available unblocked web applications (YouTube, Discord, Spotify, etc.). |
| `about.html` | `/about` | **About page.** Introduces the project, links to GitHub and Discord, and showcases the development team. |
| `settings.html` | `/settings` | **Settings page.** Allows users to customise tab name, tab icon, background image (URL or file upload), and configure the panic key/URL. |
| `changelog.html` | `/changelog` | **Changelog page.** Displays version history and updates. |
| `loader.html` | `/portal` | **Legacy proxy loader.** An older proxy interface kept for compatibility. |
| `agloader.html` | `/dashboard` | **Main proxy dashboard.** The full proxy viewer — initialises the Scramjet frame, sets up the Bare-mux/Epoxy/Wisp transport, renders the URL bar, and loads the URL stored in `localStorage.agUrl`. |
| `loading.html` | *(iframe src)* | **Loading screen.** Displayed inside the proxy iframe while the target page is loading. |
| `mobile.html` | *(redirect)* | **Mobile home page.** Optimised home page for mobile and tablet devices. |
| `mobileapps.html` | *(linked)* | **Mobile apps page.** Mobile-optimised version of the apps listing. |
| `mobilegames.html` | *(linked)* | **Mobile games page.** Mobile-optimised version of the games listing. |
| `404.html` | *(404 handler)* | **Custom 404 error page.** Served by Fastify's `setNotFoundHandler` for any unmatched route. |
| `test.html` | *(unlisted)* | **Development test page.** Used internally for testing features during development. |
| `sw.js` | `/sw.js` | **Scramjet service worker.** Intercepts all `fetch` events in the browser and routes proxied requests through Scramjet's rewriting engine. Must be registered from the root scope. |

### `static/people-secrets/` — Hidden Team Pages

Secret pages accessible via direct URL (e.g. `/snorlax`, `/burb`). Each page is a personalised page for a team member. Available pages: `snorlax.html`, `burb.html`, `derpman.html`, `bigfoot.html`. Routes are also defined for `tlochsta`, `fowntain`, `cats`.

### `static/assets/` — Static Assets

#### `static/assets/js/` — Client-Side JavaScript

| File | Purpose |
|------|---------|
| `functions.js` | **Shared utility functions.** Used by all pages. Provides `apps()` (navigate to a proxied app/game), `openLink()` (open a URL in the proxy), `send()` (navigate to a relative path), `cloak()` (open the current page inside an about:blank iframe), `setImageBackground()` (apply a URL-based background), `bgChange()` (change background colour), `setName()` (update tab title), and social link helpers (`ourDiscord`, `patreon`, `email`, `ourgithub`). |
| `agloader.js` | **Dashboard URL-bar controller.** Manages the top navigation bar inside `agloader.html` — handles URL bar input/display updates, frame navigation (forward/back/reload), fullscreen toggle, about:blank cloaking, hide-bar, exit, and Eruda DevTools injection. |
| `index.js` | **Home/search form handler.** Handles the proxy search form submission on pages that use a simple form (not the full dashboard). Normalises the input URL and redirects to `/dashboard`. |
| `loader.js` | **Legacy proxy URL bar.** Used by the older `loader.html` proxy interface. Handles URL bar input, encoding/decoding URLs with the Ultraviolet XOR codec, iframe navigation, fullscreen, and DevTools. *(Note: references the legacy Ultraviolet API — kept for compatibility.)* |
| `ubar.js` | **URL bar placeholder script.** Reserved for future URL-bar functionality; currently empty. |

#### `static/assets/css/` — Stylesheets

| File | Purpose |
|------|---------|
| `style.css` | **Global base styles.** Typography, colours, navigation bar, buttons, cards, and shared layout rules applied across all pages. |
| `index.css` | **Home page styles.** Layout and styling specific to `index.html`, including the proxy search form and hero section. |
| `apps.css` | **Apps page styles.** Grid layout and card styles for the applications listing. |
| `settings.css` | **Settings page styles.** Layout for the settings panel cards. |
| `about.css` | **About page styles.** Styles for the about/team section. |
| `changelog.css` | **Changelog page styles.** Styles for the version history list. |
| `mobile.css` | **Mobile page styles.** Layout overrides for mobile-optimised pages. |
| `ubar.css` | **URL bar styles.** Styles for the proxy dashboard URL/navigation bar rendered in `agloader.html`. |
| `animations.css` | **CSS animations.** Entrance and transition animations used site-wide (e.g. `bounce-down`). |
| `scrollbar.css` | **Custom scrollbar styles.** Applies themed scrollbar appearance across supported browsers. |
| `agmoblie.css` | **Mobile agloader styles.** Responsive style overrides for the proxy dashboard on mobile. |

#### `static/assets/img/` — Images

Contains all images used throughout the site: game/app icons, background images (`snorlax_background.jpg`, colour variants), team avatars, logos (`newlogo.png`, `icon.png`), and miscellaneous UI graphics. See the full list in the directory.

---

## 🛠️ Tech Stack

| Technology | Role |
|-----------|------|
| [Node.js](https://nodejs.org/) ≥ 20 | Server runtime |
| [Fastify](https://fastify.dev/) | HTTP web server framework |
| [@fastify/static](https://github.com/fastify/fastify-static) | Serves static files from the `static/` directory and proxy script paths |
| [Scramjet](https://github.com/MercuryWorkshop/scramjet) | Client-side URL rewriting proxy engine (service worker based) |
| [Bare-mux](https://github.com/MercuryWorkshop/bare-mux) | Transport multiplexer — abstracts the underlying transport used by Scramjet |
| [Epoxy Transport](https://github.com/MercuryWorkshop/epoxy-transport) | WebAssembly-based transport that tunnels TCP/UDP connections over WebSockets |
| [Wisp (wisp-js)](https://github.com/MercuryWorkshop/wisp-js) | Efficient WebSocket multiplexing protocol server, handles `/wisp/` WebSocket upgrades |
| [dotenv](https://github.com/motdotla/dotenv) | Loads environment variables from a `.env` file |

---

## 🚀 Local Development

### Prerequisites

- [Node.js](https://nodejs.org/) v20 or newer
- npm v7 or newer

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/Snorlaxs-Cave/Snorlaxs-Cave-v4.git
cd Snorlaxs-Cave-v4

# 2. Install dependencies
npm install

# 3. (Optional) Create a .env file to set a custom port
echo "PORT=8080" > .env

# 4. Start the server
npm start
```

The server will start and listen on `http://0.0.0.0:8080` (or the port set in `PORT`).

---

## ☁️ Deployment

### Render

The included `render.yaml` configures the project as a Docker-based web service on Render's free plan.

[![Deploy to Render](https://binbashbanana.github.io/deploy-buttons/buttons/remade/render.svg)](https://render.com)

### Vercel

The included `vercel.json` wraps `index.js` with `@vercel/node` and routes all requests to the server handler.

[![Deploy with Vercel](https://binbashbanana.github.io/deploy-buttons/buttons/remade/vercel.svg)](https://vercel.com)

### Other Platforms

[![Run on Replit](https://binbashbanana.github.io/deploy-buttons/buttons/remade/replit.svg)](https://replit.com/)
[![Remix on Glitch](https://binbashbanana.github.io/deploy-buttons/buttons/remade/glitch.svg)](https://glitch.com/)
[![Deploy on Railway](https://binbashbanana.github.io/deploy-buttons/buttons/remade/railway.svg)](https://railway.app)
[![Deploy to Koyeb](https://binbashbanana.github.io/deploy-buttons/buttons/remade/koyeb.svg)](https://app.koyeb.com)

> **Note:** Some platforms (e.g. Replit) may block proxy traffic. If you encounter issues, consider deploying on Railway, Render, or a VPS.

---

## 🌐 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8080` | The port the server listens on |

---

## 🏘️ Join the Community

<a href="https://discord.gg/Cqaa8x82Ch">
  <img src="https://invidget.switchblade.xyz/Cqaa8x82Ch?theme=dark" alt="Discord invite"/>
</a>

---

## ❤️ Support Us

**[Become a Patron on Patreon!](https://patreon.com/SnorlaxCave)**

---

## 📄 License

This project is licensed under the **GNU General Public License v3.0**. See the [LICENSE](LICENSE) file for details.
