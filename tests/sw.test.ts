/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import source from "../public/sw.js?raw";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** Opens a page through the service worker, with this network and "saved" in the cache. */
async function open(network: () => Promise<unknown>, saved: string | null = "saved") {
  const on: Record<string, (e: unknown) => void> = {};
  const self = { addEventListener: (type: string, fn: (e: unknown) => void) => (on[type] = fn), location: { origin: "https://cue.test" } };
  const caches = { match: async () => saved, open: async () => ({ put: async () => {} }) };
  new Function("self", "caches", "fetch", source)(self, caches, network);
  let answer: Promise<unknown> | undefined;
  on.fetch({ request: { method: "GET", mode: "navigate", url: "https://cue.test/lists" }, respondWith: (p: Promise<unknown>) => (answer = p) });
  await vi.advanceTimersByTimeAsync(10_000);
  return answer;
}
const page = { ok: true, clone: () => page };
const after = (ms: number) => () => new Promise((r) => setTimeout(() => r(page), ms));

test("pages come from the network, or the saved copy when it fails or hangs", async () => {
  expect(await open(after(100))).toBe(page);
  expect(await open(() => Promise.reject(new Error("offline")))).toBe("saved");
  expect(await open(() => new Promise(() => {}))).toBe("saved");
});

test("a slow network still answers when nothing is saved", async () => {
  expect(await open(after(5000), null)).toBe(page);
});

test("install fails rather than saving index.html as an asset", async () => {
  const install = (assetType: string) => {
    const on: Record<string, (e: unknown) => void> = {};
    const saved: string[] = [];
    const self = { addEventListener: (type: string, fn: (e: unknown) => void) => (on[type] = fn), skipWaiting: async () => {} };
    const caches = { open: async () => ({ put: async (f: string) => void saved.push(f) }) };
    const network = async (f: string) => {
      if (f === "/asset-manifest.json") return Response.json({ main: { file: "static/a.js" } });
      const type = f === "/" ? "text/html" : f === "/static/a.js" ? assetType : "image/png";
      return new Response("", { headers: { "content-type": type } });
    };
    new Function("self", "caches", "fetch", source)(self, caches, network);
    let done: Promise<unknown> | undefined;
    on.install({ waitUntil: (p: Promise<unknown>) => (done = p) });
    return done!.then(() => saved);
  };
  await expect(install("text/html; charset=utf-8")).rejects.toThrow("/static/a.js");
  expect(await install("text/javascript")).toEqual(expect.arrayContaining(["/", "/static/a.js"]));
});
