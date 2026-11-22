import { auth } from "./firebase.js";
import { AUTH_API_URL } from "../utils/constants.js";

/**
 * Tells the backend a sign-in happened (any method) so it can create or top
 * up the user's Firestore profile.
 */
export async function syncSession() {
  const user = auth.currentUser;
  if (!user) return;

  const token = await user.getIdToken();

  const response = await fetch(`${AUTH_API_URL}/session`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error(`session sync failed (${response.status})`);
  }
}
