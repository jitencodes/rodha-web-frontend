/**
 * Probe Socket.IO reachability for the configured API / realtime origin.
 * Usage: node scripts/probe-socket.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { io } from "socket.io-client";

function readEnv(name) {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const match = raw.match(new RegExp(`^${name}=(.*)$`, "m"));
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

function resolveOrigin() {
  const override =
    readEnv("NEXT_PUBLIC_SOCKET_BASE_URL") ||
    readEnv("NEXT_PUBLIC_REALTIME_URL");
  if (override) {
    try {
      return new URL(override).origin;
    } catch {
      return null;
    }
  }
  const base = readEnv("NEXT_PUBLIC_API_BASE_URL");
  if (!base) return null;
  try {
    return new URL(base.endsWith("/") ? base : `${base}/`).origin;
  } catch {
    return null;
  }
}

const origin = resolveOrigin();
const path = readEnv("NEXT_PUBLIC_REALTIME_PATH") || "/socket.io";

if (!origin) {
  console.error("No NEXT_PUBLIC_API_BASE_URL / NEXT_PUBLIC_REALTIME_URL configured.");
  process.exit(1);
}

console.log(`Probing ${origin} path=${path}`);

const socket = io(origin, {
  path,
  // Probe polling first — many proxies 404 WebSocket upgrade while still
  // failing HTTP polling the same way when /socket.io is not forwarded.
  transports: ["polling", "websocket"],
  auth: { token: "probe" },
  timeout: 10000,
  reconnection: false,
});

let settled = false;
const errors = [];

function finish(code, message) {
  if (settled) return;
  settled = true;
  clearTimeout(timer);
  if (code === 0) console.log(message);
  else console.error(message);
  if (errors.length) console.error("errors:", errors.join(" | "));
  socket.close();
  process.exit(code);
}

const timer = setTimeout(() => {
  finish(2, "RESULT: timeout (no successful handshake within 10s)");
}, 10000);

socket.on("connect", () => {
  finish(0, "RESULT: connected (unexpected without a valid JWT — server may be open)");
});

socket.on("connect_error", (err) => {
  const message = err?.message || String(err);
  errors.push(message);
  // Unauthorized means the socket server is up and validating JWT — success for reachability.
  if (message === "unauthorized" || /unauthorized/i.test(message)) {
    finish(0, "RESULT: reachable (handshake rejected token as expected)");
    return;
  }
  // Keep listening briefly so Engine.IO can fall through transports.
});
