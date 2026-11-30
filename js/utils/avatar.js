/* =========================================================
   DEFAULT AVATAR — the first letter of the name on a coloured disc,
   the way WhatsApp does it. One generator for every place an avatar
   is shown, so a person without a picture looks the same everywhere.

   The colour is picked from the name, so it is stable (same person,
   same colour, on every device) without storing anything.
========================================================= */

// Mid-dark tones: a white letter stays readable on every one of them.
const COLOURS = [
  "#c0392b", "#b4530f", "#8f6a00", "#2e7d4f", "#00796b", "#0277bd",
  "#3949ab", "#7b1fa2", "#ad1457", "#6d4c41", "#455a64", "#5b7a00"
];

const FALLBACK_NAME = "Joule User";
const cache = new Map();

function hash(text) {
  let h = 5381;

  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  }

  return h;
}

function escapeXml(char) {
  return char.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
}

/** An <img src>-ready data URL for this name's default avatar. */
export function letterAvatar(name) {
  const clean = (name || "").trim() || FALLBACK_NAME;

  if (cache.has(clean)) return cache.get(clean);

  const letter = escapeXml(Array.from(clean)[0].toUpperCase());
  const colour = COLOURS[hash(clean.toLowerCase()) % COLOURS.length];

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<circle cx="50" cy="50" r="50" fill="${colour}"/>` +
    `<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" font-size="46" font-weight="600" fill="#fff">${letter}</text>` +
    `</svg>`;

  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  cache.set(clean, url);
  return url;
}
