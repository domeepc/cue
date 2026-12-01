// Generates the Convex Auth signing keys and stores them in the current Convex deployment's env.
// Keys are passed straight to `convex env set` and never printed.
// Usage: node scripts/setup-auth.mjs [site-url] [--prod]   (extra args go to `convex env set`)
import { execFileSync } from "node:child_process";
import { exportJWK, exportPKCS8, generateKeyPair } from "jose";

const siteUrl = process.argv[2] ?? "http://localhost:5173";
const flags = process.argv.slice(3);
const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8 = await exportPKCS8(privateKey);
const jwks = JSON.stringify({ keys: [{ use: "sig", ...(await exportJWK(publicKey)) }] });

const set = (name, value) =>
  execFileSync("pnpm", ["exec", "convex", "env", "set", ...flags, "--", name, value], { stdio: ["ignore", "ignore", "inherit"] });
set("JWT_PRIVATE_KEY", pkcs8.trimEnd().replace(/\n/g, " "));
set("JWKS", jwks);
set("SITE_URL", siteUrl);
console.log(`Auth keys set. SITE_URL=${siteUrl}`);
