// The one-time token that hands an anonymous account's lists to the account its owner signs in with.
// Kept in localStorage so the hand-over still happens if the page reloads mid sign-in.
const KEY = "cue:transfer";

export function saveTransfer(token: string) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // storage blocked: the lists stay with the anonymous session
  }
}

export function takeTransfer(): string | null {
  try {
    const token = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    return token;
  } catch {
    return null;
  }
}
