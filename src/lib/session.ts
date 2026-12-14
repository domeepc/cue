import { createContext, useContext } from "react";

export const SignInContext = createContext<(reason?: string) => void>(() => {});
/** Opens the sign-in dialog, for things that need a real account (reviews, keeping lists across devices). */
export const useRequireSignIn = () => useContext(SignInContext);

export const EnsureUserContext = createContext<() => Promise<void>>(async () => {});
/**
 * Makes sure there is a session, signing in anonymously if needed, so lists work without an account.
 * Resolves once the server has accepted the session, so the next mutation runs as that user.
 */
export const useEnsureUser = () => useContext(EnsureUserContext);
