import { PROFILE_API_URL } from "../utils/constants.js";
import { auth } from "../auth/firebase.js";

/**
 * Permanently deletes the signed-in account on the backend. The caller must have
 * re-authenticated just before: the token is force-refreshed so it carries the new sign-in
 * time, which the backend checks.
 */
export async function deleteAccount() {
  const token = await auth.currentUser.getIdToken(true);

  const res = await fetch(`${PROFILE_API_URL}/account`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Couldn't delete your account. Please try again.");
  }
}
