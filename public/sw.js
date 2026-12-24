// Offline app shell for the installed app. Show data arrives over Convex's websocket and is not cached here.
// The build puts its own version here (vite.config.ts), so each deploy saves its files again and drops the old ones.
const CACHE = "cue-dev";

// Mid-deploy, a missing file comes back as index.html with status 200. Saving that as a script or stylesheet breaks the app.
const isFile = (res) => res.ok && !res.headers.get("content-type")?.startsWith("text/html");

self.addEventListener("install", (event) => {
  // Precache every built file (lazy pages included) so any screen opens offline, not just the ones visited.
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const files = ["/", "/manifest.webmanifest", "/favicon.svg", "/icons/icon-192.png", "/icons/apple-touch-icon.png"];
      try {
        const manifest = await (await fetch("/asset-manifest.json", { cache: "no-store" })).json();
        for (const chunk of Object.values(manifest)) {
          for (const f of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) if (f) files.push(`/${f}`);
        }
      } catch {
        // no build manifest: the shell above still works, other files cache as they load
      }
      await Promise.all(
        [...new Set(files)].map(async (f) => {
          const res = await fetch(f, { cache: "reload" }); // skip the browser's cache, which may hold a bad copy
          if (f === "/" ? !res.ok : !isFile(res)) throw new Error(`Bad response for ${f}`); // the browser retries the install later
          await cache.put(f, res);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // Network first so a new deploy shows up at once; every route is the same index.html, cached as "/".
    // The saved page steps in when the network fails, or hasn't answered in 3 s (one bar of signal can hang for minutes).
    const fresh = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put("/", copy));
      }
      return res;
    });
    const saved = () => caches.match("/");
    const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(saved).then((hit) => hit ?? fresh);
    event.respondWith(Promise.race([fresh.catch(saved), slow]));
    return;
  }

  if (/^\/(assets|icons|flags)\//.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ??
          fetch(req).then((res) => {
            if (isFile(res)) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

// Push from the daily check in convex/notify.ts. iOS only delivers these to the Home Screen app.
self.addEventListener("push", (event) => {
  const { title, body, url, tag } = event.data?.json() ?? {};
  if (!title) return;
  event.waitUntil(self.registration.showNotification(title, { body, tag, data: { url }, icon: "/icons/icon-192.png" }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    (async () => {
      const open = (await self.clients.matchAll({ type: "window" }))[0];
      try {
        await open.focus();
        await open.navigate(url);
      } catch {
        await self.clients.openWindow(url); // no open window, or navigate unsupported
      }
    })(),
  );
});
