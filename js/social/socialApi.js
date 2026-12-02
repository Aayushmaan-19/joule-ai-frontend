import { SOCIAL_API_URL, FILES_API_URL } from "../utils/constants.js";
import { getToken } from "../auth/getToken.js";

/** The backend's `{ error }` message for a failed response, or a generic one. */
async function readError(response) {
  try {
    return (await response.json()).error || "Request failed";
  } catch {
    return "Request failed";
  }
}

async function post(path, body) {
  const token = await getToken();

  const response = await fetch(`${SOCIAL_API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) throw new Error(await readError(response));

  return response.json();
}

export function sendFollowRequest(targetUid) {
  return post("/follow", { targetUid });
}

export function acceptFollowRequest(requesterUid) {
  return post("/follow/accept", { requesterUid });
}

export function declineFollowRequest(requesterUid) {
  return post("/follow/decline", { requesterUid });
}

export function cancelFollowRequest(targetUid) {
  return post("/follow/cancel", { targetUid });
}

export function unfollow(targetUid) {
  return post("/unfollow", { targetUid });
}

export function sendMessage(toUid, text, replyTo = null) {
  return post("/message/send", { toUid, text, replyTo });
}

/** Sends a file as a message. FormData, not JSON: the browser sets the multipart boundary itself. */
export async function sendAttachment(toUid, file, replyTo = null) {
  const form = new FormData();
  form.append("toUid", toUid);
  if (replyTo) form.append("replyTo", JSON.stringify(replyTo));
  form.append("file", file);

  const response = await fetch(`${SOCIAL_API_URL}/message/attachment`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getToken()}` },
    body: form
  });

  if (!response.ok) throw new Error(await readError(response));

  return response.json();
}

/** A short-lived link to a message's file. `download` makes the browser save it instead of showing it. */
export async function fetchAttachmentUrl(conversationId, messageId, download = false) {
  const query = new URLSearchParams({ conversationId, messageId, ...(download && { download: "1" }) });

  const response = await fetch(`${FILES_API_URL}/url?${query}`, {
    headers: { Authorization: `Bearer ${await getToken()}` }
  });

  if (!response.ok) throw new Error(await readError(response));

  return (await response.json()).url;
}

export function editMessage(conversationId, messageId, text) {
  return post("/message/edit", { conversationId, messageId, text });
}

export function deleteMessage(conversationId, messageId) {
  return post("/message/delete", { conversationId, messageId });
}

export function reactToMessage(conversationId, messageId, emoji) {
  return post("/message/react", { conversationId, messageId, emoji });
}

export function forwardMessage(conversationId, messageId, toUid) {
  return post("/message/forward", { conversationId, messageId, toUid });
}

export function markConversationRead(conversationId) {
  return post("/message/read", { conversationId });
}

export function pingTyping(conversationId) {
  return post("/typing", { conversationId });
}
