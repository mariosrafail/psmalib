(function () {
  "use strict";
  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var stage = document.getElementById("mainView");

  function fitStage() {
    if (!stage) return;
    var viewportWidth = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    var viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var scale = Math.min(viewportWidth / DESIGN_WIDTH, viewportHeight / DESIGN_HEIGHT);
    stage.style.setProperty("--stage-scale", String(scale));
  }

  fitStage();
  window.addEventListener("resize", fitStage);
  window.addEventListener("orientationchange", fitStage);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", fitStage);

  var appContent = document.getElementById("app-content");
  var activeModal = null;
  var lastFocusedElement = null;
  var closeTimer = null;

  function getFocusable(modal) {
    return Array.prototype.slice.call(modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )).filter(function (element) {
      return !element.disabled && element.offsetParent !== null;
    });
  }

  function blockBackground(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) appContent.setAttribute("aria-hidden", "true");
    else appContent.removeAttribute("aria-hidden");
  }

  function openModal(modal, trigger) {
    if (!modal) return;
    if (closeTimer) window.clearTimeout(closeTimer);
    lastFocusedElement = trigger || document.activeElement;
    activeModal = modal;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.remove("is-closing");
    if (trigger) trigger.setAttribute("aria-expanded", "true");
    blockBackground(true);
    document.body.classList.add("modal-open");
    var focusable = getFocusable(modal);
    if (focusable.length) focusable[0].focus();
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    var trigger = modal.id === "info-modal"
      ? document.querySelector(".info-toggle")
      : document.querySelector(".photo-open");
    modal.classList.add("is-closing");
    document.body.classList.remove("modal-open");
    closeTimer = window.setTimeout(function () {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      modal.classList.remove("is-closing");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
      activeModal = null;
      blockBackground(false);
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    }, 220);
  }

  document.addEventListener("click", function (event) {
    var infoTrigger = event.target.closest(".info-toggle");
    var photoTrigger = event.target.closest(".photo-open");
    if (infoTrigger) openModal(document.getElementById("info-modal"), infoTrigger);
    if (photoTrigger) openModal(document.getElementById("photo-modal"), photoTrigger);
    if (event.target.closest("[data-close-modal]")) closeModal(document.getElementById("info-modal"));
    if (event.target.closest("[data-close-photo]")) closeModal(document.getElementById("photo-modal"));
  });

  document.addEventListener("keydown", function (event) {
    if (!activeModal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal(activeModal);
      return;
    }
    if (event.key !== "Tab") return;
    var focusable = getFocusable(activeModal);
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}());
