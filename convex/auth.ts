import Google from "@auth/core/providers/google";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

// OAuth may return to the website (default rule) or the mobile app. Expo Go's exp:// links are
// only allowed where AUTH_ALLOW_EXPO_GO=true (dev), since any Expo project can claim that scheme.
export async function oauthRedirect({ redirectTo }: { redirectTo: string }) {
  if (redirectTo.startsWith("cue://")) return redirectTo;
  if (redirectTo.startsWith("exp://") && process.env.AUTH_ALLOW_EXPO_GO === "true") return redirectTo;
  const site = process.env.SITE_URL!.replace(/\/$/, "");
  if (redirectTo.startsWith("?") || redirectTo.startsWith("/")) return `${site}${redirectTo}`;
  // The bare domain serves the app too; OAuth must return to the origin it started on, whose storage holds the verifier.
  for (const s of new Set([site, site.replace("://www.", "://")])) {
    if (redirectTo === s || redirectTo.startsWith(`${s}/`) || redirectTo.startsWith(`${s}?`)) return redirectTo;
  }
  throw new Error(`Invalid redirectTo ${redirectTo}`);
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    // Lets people keep lists without signing up; convex/users.ts moves them over when they do.
    Anonymous,
    // Reads AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from the Convex env.
    Google({
      // Keep only what Cue uses: no profile picture. An account links to an existing one only
      // through a verified email, so password accounts (unverified) stay separate.
      profile(p) {
        const email = String(p.email ?? "").trim().toLowerCase();
        const name = String(p.name ?? "").trim().slice(0, 40);
        return { id: p.sub, email, name: name || email.split("@")[0], emailVerified: p.email_verified === true };
      },
    }),
    // Default Password checks enforce 8+ characters; passwords are hashed with Scrypt.
    Password({
      profile(params): { email: string; [key: string]: string } {
        const email = String(params.email ?? "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
          throw new ConvexError("Enter a valid email address.");
        }
        const name = String(params.name ?? "").trim().slice(0, 40);
        // Sign-in sends no name; only sign-up sets it.
        if (params.flow !== "signUp") return { email };
        return { email, name: name || email.split("@")[0] };
      },
    }),
  ],
  callbacks: {
    redirect: oauthRedirect,
  },
});
