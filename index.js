/**
 * @file index.js
 * @description Main server entry point for Snorlax's Cave v4.
 *
 * Responsibilities:
 *  - Creates an HTTP server using Node's built-in `http` module, wrapped by Fastify.
 *  - Sets Cross-Origin isolation headers (`COOP` / `COEP`) required by SharedArrayBuffer
 *    which is used by the Scramjet WASM proxy engine.
 *  - Handles WebSocket `upgrade` events and routes `/wisp/` connections to the Wisp server.
 *  - Serves the static frontend from `./static/` at the root path.
 *  - Serves Scramjet scripts at `/scram/`, Epoxy at `/epoxy/`, and Bare-mux at `/baremux/`.
 *  - Defines friendly URL routes that map short paths to the corresponding HTML files.
 *  - Serves hidden "secrets" pages for each team member at their name-based URL.
 *  - Returns `404.html` for any unmatched route.
 *  - Listens on `process.env.PORT` (default `8080`) on all interfaces (`0.0.0.0`).
 *  - Handles `SIGINT` / `SIGTERM` for graceful shutdown.
 */

import { createServer } from "node:http";
import { fileURLToPath } from "url";
import { hostname } from "node:os";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import * as dotenv from "dotenv";
dotenv.config();

/** Absolute path to the `./static/` directory which contains all frontend assets. */
const publicPath = fileURLToPath(new URL("./static/", import.meta.url));

// Suppress verbose Wisp server logs.
logging.set_level(logging.NONE);

// Configure the Wisp WebSocket proxy server options.
Object.assign(wisp.options, {
  /** Disable UDP streaming (only TCP is permitted). */
  allow_udp_streams: false,
  /** Block connections to example.com (used in tests/demos). */
  hostname_blacklist: [/example\.com/],
  /** Use Cloudflare's family-safe DNS resolvers. */
  dns_servers: ["1.1.1.3", "1.0.0.3"]
});

/**
 * Fastify instance created with a custom `serverFactory`.
 *
 * The factory wraps a plain Node.js HTTP server so we can:
 *  1. Attach Cross-Origin isolation headers to every HTTP response.
 *  2. Intercept WebSocket upgrade requests and route `/wisp/` to the Wisp server.
 */
const fastify = Fastify({
  serverFactory: (handler) => {
    return createServer()
      .on("request", (req, res) => {
        res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
        res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
        handler(req, res);
      })
      .on("upgrade", (req, socket, head) => {
        if (req.url.endsWith("/wisp/")) wisp.routeRequest(req, socket, head);
        else socket.end();
      });
  },
});

// Serve the main frontend from ./static/ at the root.
fastify.register(fastifyStatic, {
  root: publicPath,
  decorateReply: true,
});

// Serve Scramjet proxy scripts at /scram/.
fastify.register(fastifyStatic, {
  root: scramjetPath,
  prefix: "/scram/",
  decorateReply: false,
});

// Serve Epoxy transport WASM/JS at /epoxy/.
fastify.register(fastifyStatic, {
  root: epoxyPath,
  prefix: "/epoxy/",
  decorateReply: false,
});

// Serve Bare-mux worker/client at /baremux/.
fastify.register(fastifyStatic, {
  root: baremuxPath,
  prefix: "/baremux/",
  decorateReply: false,
});

/**
 * Health-check endpoint used by deployment platforms (e.g. Render) to verify
 * the service is running.
 *
 * @route GET /check-domain
 * @returns {string} Plain text "OK" with HTTP 200.
 */
fastify.get("/check-domain", (req, reply) => {
  reply.code(200).send("OK");
});

// Friendly page routes that map short names to the actual HTML files.
fastify.get("/math", (req, reply) => reply.sendFile("games.html"));       // Games page
fastify.get("/english", (req, reply) => reply.sendFile("apps.html"));     // Apps page
fastify.get("/about", (req, reply) => reply.sendFile("about.html"));      // About page
fastify.get("/settings", (req, reply) => reply.sendFile("settings.html")); // Settings page
fastify.get("/changelog", (req, reply) => reply.sendFile("changelog.html")); // Changelog page
fastify.get("/portal", (req, reply) => reply.sendFile("loader.html"));    // Legacy proxy loader
fastify.get("/dashboard", (req, reply) => reply.sendFile("agloader.html")); // Main proxy dashboard

/**
 * Hidden team member "secrets" pages.
 * Each name maps to a corresponding HTML file in `static/people-secrets/`.
 *
 * @type {string[]}
 */
const secrets = ["snorlax", "tlochsta", "fowntain", "bigfoot", "burb", "derpman", "cats"];
secrets.forEach(s => {
  fastify.get(`/${s}`, (req, reply) => reply.sendFile(`people-secrets/${s}.html`));
});

/**
 * Catch-all 404 handler. Serves the custom `404.html` page for any route that
 * does not match any of the registered routes above.
 */
fastify.setNotFoundHandler((req, reply) => {
  return reply.code(404).type('text/html').sendFile('404.html');
})

// Register graceful shutdown handlers for both Ctrl+C and system SIGTERM.
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

/**
 * Gracefully shuts down the Fastify server and exits the process.
 * Called on `SIGINT` (Ctrl+C) and `SIGTERM` (deployment platform stop signal).
 */
function shutdown() {
  fastify.close();
  process.exit(0);
}

/** The port the server listens on, read from `process.env.PORT`. Defaults to `8080`. */
let port = parseInt(process.env.PORT || "");
if (isNaN(port)) port = 8080;

fastify.listen({
  port: port,
  host: "0.0.0.0",
}).then(() => {
  console.log(`Snorlax's Cave listening on port ${port}`);
});
