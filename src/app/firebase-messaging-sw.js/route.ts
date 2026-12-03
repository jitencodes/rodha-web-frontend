import { getFirebaseWebConfig } from "@/lib/firebase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Service worker script with Firebase web config baked from env.
 * Registered as `/firebase-messaging-sw.js`.
 */
export function GET() {
  const config = getFirebaseWebConfig();
  if (!config) {
    return new Response("// Firebase is not configured\n", {
      status: 404,
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const body = `/* Rodha FCM service worker — generated from env */
importScripts("https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js");

firebase.initializeApp(${JSON.stringify(config)});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
  const title =
    (payload.notification && payload.notification.title) ||
    (payload.data && payload.data.title) ||
    "Rodha";
  const options = {
    body:
      (payload.notification && payload.notification.body) ||
      (payload.data && payload.data.body) ||
      "",
    icon: "/favicon.png",
    data: payload.data || {},
  };
  self.registration.showNotification(title, options);
});
`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/",
    },
  });
}
