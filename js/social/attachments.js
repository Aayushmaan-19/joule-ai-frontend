import { fetchAttachmentUrl } from "./socialApi.js";

/* =========================================================
   Chat files: what may be sent, how it is described, and the
   short-lived links used to show or download it.
   The server checks all of this again; these checks only give
   an instant answer before anything is uploaded.
========================================================= */

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"];
const DOCUMENT_EXTENSIONS = ["pdf", "txt", "doc", "docx", "xls", "xlsx", "ppt", "pptx"];

/** For <input type="file" accept="…">. */
export const ACCEPT = [...IMAGE_EXTENSIONS, ...DOCUMENT_EXTENSIONS].map(ext => `.${ext}`).join(",");

const extensionOf = name => (name.split(".").pop() || "").toLowerCase();

export function isImageName(name) {
  return IMAGE_EXTENSIONS.includes(extensionOf(name));
}

/** An error message for a file we won't send, or null when it looks fine. */
export function checkFile(file) {
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_FILE_BYTES) return `That file is too large (max ${MAX_FILE_BYTES / 1024 / 1024} MB).`;

  if (![...IMAGE_EXTENSIONS, ...DOCUMENT_EXTENSIONS].includes(extensionOf(file.name))) {
    return "You can send images, PDF, text, and Word, Excel or PowerPoint files.";
  }

  return null;
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** The short badge shown on a file chip. */
export function badgeFor(name) {
  const ext = extensionOf(name);
  if (ext === "pdf") return "PDF";
  if (ext === "txt") return "TXT";
  if (ext.startsWith("doc")) return "DOC";
  if (ext.startsWith("xls")) return "XLS";
  if (ext.startsWith("ppt")) return "PPT";
  return "FILE";
}

/** What a reply quote, or the conversation list, says for a message that is a file. */
export function previewOf(message) {
  if (!message.attachment) return message.text;
  return message.attachment.kind === "image" ? "📷 Photo" : `📎 ${message.attachment.name}`;
}

/* ---------- image links ----------
   The server's links last 5 minutes. The thread redraws often, so the link for each photo
   is remembered (a little under its lifetime) instead of being asked for again each time. */

const LINK_TTL_MS = 4 * 60 * 1000;
const links = new Map();      // messageId -> { url, expiresAt }
const inFlight = new Set();   // messageIds being fetched right now

export function cachedImageUrl(messageId) {
  const entry = links.get(messageId);
  return entry && entry.expiresAt > Date.now() ? entry.url : null;
}

export function forgetImageUrl(messageId) {
  links.delete(messageId);
}

/** Fetches a photo's link unless one is already known or on its way. Resolves true when a new link arrived. */
export async function loadImageUrl(conversationId, messageId) {
  if (cachedImageUrl(messageId) || inFlight.has(messageId)) return false;

  inFlight.add(messageId);

  try {
    const url = await fetchAttachmentUrl(conversationId, messageId);
    links.set(messageId, { url, expiresAt: Date.now() + LINK_TTL_MS });
    return true;
  } catch (err) {
    console.error("Couldn't load a photo:", err.message);
    return false;
  } finally {
    inFlight.delete(messageId);
  }
}

/** Saves a file to the device: fetches a fresh download link (never cached) and follows it. */
export async function downloadFile(conversationId, messageId) {
  const url = await fetchAttachmentUrl(conversationId, messageId, true);

  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener";
  a.click();
}
