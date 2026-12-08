"use node";
import { v } from "convex/values";
import webpush, { WebPushError } from "web-push";
import { internalAction } from "./_generated/server";

/** Sends each message (web-push encrypts and signs it). Returns the endpoints the push service says are gone. */
export const send = internalAction({
  args: { messages: v.array(v.object({ endpoint: v.string(), p256dh: v.string(), auth: v.string(), payload: v.string() })) },
  handler: async (_ctx, { messages }) => {
    // Apple requires a VAPID subject: the site's https URL works.
    webpush.setVapidDetails(process.env.SITE_URL!, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    const gone: string[] = [];
    for (const m of messages) {
      try {
        await webpush.sendNotification({ endpoint: m.endpoint, keys: { p256dh: m.p256dh, auth: m.auth } }, m.payload, { TTL: 24 * 60 * 60 });
      } catch (err) {
        if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) gone.push(m.endpoint);
        else console.error("webpush: send failed", err);
      }
    }
    return gone;
  },
});
