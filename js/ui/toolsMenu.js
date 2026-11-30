import { toolsBtn, toolsMenu } from "../utils/dom.js";

function isMenuOpen() {
  return !toolsMenu.classList.contains("hidden");
}

function openMenu() {
  toolsMenu.classList.remove("hidden");
  toolsBtn.classList.add("open");
  toolsBtn.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  toolsMenu.classList.add("hidden");
  toolsBtn.classList.remove("open");
  toolsBtn.setAttribute("aria-expanded", "false");
}

toolsBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  isMenuOpen() ? closeMenu() : openMenu();
});

document.addEventListener("click", (e) => {
  if (isMenuOpen() && !toolsMenu.contains(e.target) && e.target !== toolsBtn) {
    closeMenu();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isMenuOpen()) {
    closeMenu();
  }
});
