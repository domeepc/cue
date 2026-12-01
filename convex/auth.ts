import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    // Lets people keep lists without signing up; convex/users.ts moves them over when they do.
    Anonymous,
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
});
