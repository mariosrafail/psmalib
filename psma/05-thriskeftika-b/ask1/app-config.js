window.titlos = "Δραστηριότητα σύνοψης / αξιολόγησης";

document.addEventListener("DOMContentLoaded", () => {
  const appTitle = window.titlos || "";

  if (appTitle) {
    document.title = appTitle;
  }

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle && appTitle) {
    ogTitle.setAttribute("content", appTitle);
  }

  document.querySelectorAll("[data-app-title]").forEach((element) => {
    element.textContent = appTitle;
  });
});
