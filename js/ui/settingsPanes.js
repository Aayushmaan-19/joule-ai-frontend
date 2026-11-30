/* =========================================================
   Settings panes. On desktop the Settings panel shows one section at a
   time, chosen from the side nav; on mobile all sections are stacked in
   one scrolling page and the nav is hidden (see css/profile.css).
========================================================= */

const navButtons = [...document.querySelectorAll(".st-nav-btn")];
const panes = [...document.querySelectorAll(".st-pane")];
const body = document.getElementById("stBody");

export function showPane(name) {
  navButtons.forEach(btn => {
    const active = btn.dataset.pane === name;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-current", String(active));
  });

  panes.forEach(pane => pane.classList.toggle("active", pane.dataset.pane === name));

  body.scrollTop = 0;
}

navButtons.forEach(btn => {
  btn.addEventListener("click", () => showPane(btn.dataset.pane));
});
