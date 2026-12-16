import { getSocketProxyTarget } from "@/lib/api/env";

export const runtime = "nodejs";
/** Engine.IO long-poll can sit open until the next event / ping. */
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

function buildUpstreamUrl(request: Request, path: string[] | undefined): string | null {
  const target = getSocketProxyTarget();
  if (!target) return null;
  const incoming = new URL(request.url);
  const rest = path?.filter(Boolean).join("/") ?? "";
  const base = `${target.replace(/\/$/, "")}/socket.io`;
  const pathname = rest ? `${base}/${rest}` : `${base}/`;
  return `${pathname}${incoming.search}`;
}

function forwardRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (HOP_BY_HOP.has(key.toLowerCase())) return;
    headers.set(key, value);
  });
  return headers;
}

function forwardResponseHeaders(upstream: Headers): Headers {
  const headers = new Headers();
  upstream.forEach((value, key) => {
    if (HOP_BY_HOP.has(key.toLowerCase())) return;
    headers.set(key, value);
  });
  // Avoid CDN caching of Engine.IO payloads.
  headers.set("Cache-Control", "no-store");
  return headers;
}

async function proxy(
  request: Request,
  context: { params: Promise<{ path?: string[] }> }
): Promise<Response> {
  const { path } = await context.params;
  const upstreamUrl = buildUpstreamUrl(request, path);
  if (!upstreamUrl) {
    return Response.json(
      {
        ok: false,
        error:
          "Socket proxy is not configured. Set NEXT_PUBLIC_SOCKET_BASE_URL to the Node Socket.IO origin.",
      },
      { status: 503 }
    );
  }

  try {
    const method = request.method.toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";
    const upstream = await fetch(upstreamUrl, {
      method,
      headers: forwardRequestHeaders(request),
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    });

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: forwardResponseHeaders(upstream.headers),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Socket upstream unreachable";
    if (process.env.NODE_ENV === "development") {
      console.warn("[socket-proxy]", upstreamUrl, message);
    }
    return Response.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  return proxy(request, context);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  return proxy(request, context);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  return proxy(request, context);
}

export async function OPTIONS(
  request: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  return proxy(request, context);
}
