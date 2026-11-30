import { API_URL } from "../utils/constants.js";
import { getTokenOptional } from "../auth/getToken.js";
import state from "../config/state.js";

// When the model calls a tool, the backend appends TOOL_MARKER + a JSON object to the end
// of the stream (see Backend/Routes/ai.js). Everything from the marker on is not reply text.
const TOOL_MARKER = "\u001e";

/**
 * A generated image is stored in the chat as an HTML <img> holding the whole picture as a
 * data: URL — hundreds of KB. Sending that back as "history" would blow the model's context,
 * so history carries a one-line stand-in instead.
 */
function forModel(message) {
  if (message.role !== "bot" || !message.content.includes("generated-image-wrapper")) {
    return message;
  }

  const alt = /alt="([^"]*)"/.exec(message.content)?.[1] ?? "";

  return { role: "bot", content: `[Joule generated an image for: ${alt}]` };
}

/**
 * Streams the AI's reply, calling onChunk(delta) with each new piece of
 * text as it arrives from the backend — not the accumulated text so far —
 * so the caller can append-and-animate rather than re-render everything.
 *
 * @param {string} message
 * @param {(delta: string) => void} onChunk
 * @returns {Promise<{ reply: string, toolCall: { name: string, prompt: string }|null, remaining: number|null, limit: number|null }>}
 */
export async function getAIReply(message, onChunk) {
  const token = await getTokenOptional();

  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const allMessages = state.chat.messages;
  const historyToSend = allMessages.slice(0, -1).slice(-10).map(forModel);

  const response = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message,
      history: historyToSend
    })
  });

  if (!response.ok) {
    let errorMessage = "Request failed";

    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorData.message || errorMessage;
    } catch {
    }

    throw new Error(errorMessage);
  }

  const remainingHeader = response.headers.get("X-Remaining");
  const limitHeader = response.headers.get("X-Limit");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let shown = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    raw += decoder.decode(value, { stream: true });

    // Only text before the marker is shown; the marker may arrive mid-chunk.
    const markerAt = raw.indexOf(TOOL_MARKER);
    const textEnd = markerAt === -1 ? raw.length : markerAt;

    if (textEnd > shown) {
      onChunk(raw.slice(shown, textEnd));
      shown = textEnd;
    }
  }

  const markerAt = raw.indexOf(TOOL_MARKER);

  return {
    reply: markerAt === -1 ? raw : raw.slice(0, markerAt),
    toolCall: markerAt === -1 ? null : JSON.parse(raw.slice(markerAt + 1)),
    remaining: remainingHeader !== null ? Number(remainingHeader) : null,
    limit: limitHeader !== null ? Number(limitHeader) : null
  };
}
