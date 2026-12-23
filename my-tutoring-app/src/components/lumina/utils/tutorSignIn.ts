import { getAuth, onAuthStateChanged } from 'firebase/auth';

/**
 * The sign-in the live tutor needs. `none` means trying again can't help (nobody is signed in, or the account's sign-in has
 * ended), so the lesson goes on without a tutor. A dropped connection throws instead, because trying again can help.
 */
export type TutorSignIn = { token: string } | 'none';

const ENDED = ['app/no-app', 'auth/user-token-expired', 'auth/invalid-user-token', 'auth/user-disabled', 'auth/user-not-found'];

export async function tutorSignIn(refresh = false): Promise<TutorSignIn> {
  try {
    const auth = getAuth();
    // Just after a page load the saved sign-in is still being read, and `currentUser` is null until it has been.
    await auth.authStateReady();
    const token = await auth.currentUser?.getIdToken(refresh);
    return token ? { token } : 'none';
  } catch (error) {
    if (ENDED.includes((error as { code?: string } | null)?.code ?? '')) return 'none';
    throw error;
  }
}

/** Calls back when a different account signs in while the page is open. */
export function onNewSignIn(changed: () => void): () => void {
  let uid: string | null | undefined;
  try {
    return onAuthStateChanged(getAuth(), user => {
      const before = uid;
      uid = user?.uid ?? null;
      if (uid && before !== undefined && uid !== before) changed();
    });
  } catch {
    return () => {}; // No Firebase on this page: nobody can sign in.
  }
}
