import { useConvex, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import { toast, toastError } from "../components/Toast";
import { errorMessage } from "./format";

// The service worker only registers in production (src/main.tsx). On iPhone, PushManager exists only in the Home Screen app.
const supported = () => import.meta.env.PROD && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** VAPID public key (base64url) → the bytes pushManager.subscribe wants. */
function keyBytes(key: string) {
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** This device's push notifications: whether they're on, and a toggle for a button's click. */
export function usePush() {
  const convex = useConvex();
  const key = useQuery(api.notify.vapidKey);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = (sub: PushSubscription) => {
    const { endpoint, keys } = sub.toJSON();
    return convex.mutation(api.notify.subscribe, { endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth });
  };

  useEffect(() => {
    if (!supported()) return;
    void navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        setOn(!!sub);
        // Re-save on load, so a device that switched accounts or was dropped server-side keeps working.
        if (sub) void save(sub).catch(() => {});
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Stops alerts on this device. Doesn't wait for the server, so signing out offline can't hang: it drops a dead device on the next send. */
  const turnOff = async () => {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) {
      void convex.mutation(api.notify.unsubscribe, { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
    setOn(false);
  };

  const toggle = async () => {
    if (!supported()) return toastError("On iPhone: tap Share → Add to Home Screen, open Cue from there, then turn on notifications.");
    if (!key) return toastError("Notifications aren't set up yet.");
    setBusy(true);
    try {
      if (on) return await turnOff();
      // Ask first, while still inside the tap: iOS refuses the prompt once the gesture is gone.
      if ((await Notification.requestPermission()) !== "granted") return toastError("Notifications are blocked. Allow them for Cue in Settings.");
      const reg = await navigator.serviceWorker.ready;
      await save(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
      setOn(true);
      toast("Notifications on: releases, new seasons and new episodes of shows on your lists.");
    } catch (e) {
      toastError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return { on, busy, toggle, turnOff };
}
