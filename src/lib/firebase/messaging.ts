"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type Messaging,
  type MessagePayload,
} from "firebase/messaging";

import {
  getFirebaseVapidKey,
  getFirebaseWebConfig,
} from "@/lib/firebase/config";

const FCM_TOKEN_STORAGE_KEY = "rodha_fcm_token";

let app: FirebaseApp | null = null;
let messaging: Messaging | null = null;

function getFirebaseApp(): FirebaseApp | null {
  const config = getFirebaseWebConfig();
  if (!config || typeof window === "undefined") return null;
  if (app) return app;
  app = getApps()[0] ?? initializeApp(config);
  return app;
}

async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (messaging) return messaging;
  if (!(await isSupported())) return null;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  messaging = getMessaging(firebaseApp);
  return messaging;
}

export async function registerFirebaseMessagingSw(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/",
    });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[fcm] service worker register failed", error);
    }
    return null;
  }
}

/**
 * Request notification permission (if needed) and return an FCM registration token.
 * Returns null when Firebase env is missing, unsupported, or permission denied.
 */
export async function getFcmRegistrationToken(): Promise<string | null> {
  const vapidKey = getFirebaseVapidKey();
  if (!vapidKey) return null;

  const instance = await getFirebaseMessaging();
  if (!instance) return null;

  if (typeof Notification !== "undefined" && Notification.permission === "denied") {
    return null;
  }

  if (typeof Notification !== "undefined" && Notification.permission === "default") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return null;
  }

  const registration = await registerFirebaseMessagingSw();
  if (!registration) return null;

  try {
    const token = await getToken(instance, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    const value = token?.trim() || null;
    if (value && typeof localStorage !== "undefined") {
      localStorage.setItem(FCM_TOKEN_STORAGE_KEY, value);
    }
    return value;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[fcm] getToken failed", error);
    }
    return null;
  }
}

export function readCachedFcmToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(FCM_TOKEN_STORAGE_KEY)?.trim() || null;
}

export function clearCachedFcmToken(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
}

/** Foreground messages while the tab is open. */
export async function subscribeForegroundMessages(
  onPayload: (payload: MessagePayload) => void
): Promise<() => void> {
  const instance = await getFirebaseMessaging();
  if (!instance) return () => undefined;
  return onMessage(instance, onPayload);
}
