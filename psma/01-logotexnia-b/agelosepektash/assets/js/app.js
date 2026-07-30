(function () {
  'use strict';

  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var stage = document.getElementById('mainView');

  function fitStage() {
    if (!stage) return;
    var viewportWidth = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    var viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var scale = Math.min(viewportWidth / DESIGN_WIDTH, viewportHeight / DESIGN_HEIGHT);
    stage.style.setProperty('--stage-scale', String(scale));
  }

  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', fitStage);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitStage);

  var modal = document.getElementById('info-modal');
  var openButton = document.querySelector('.info-toggle');
  var closeTargets = document.querySelectorAll('[data-close-modal]');
  var appContent = document.getElementById('app-content');
  var lastFocusedElement = null;

  function setBackgroundBlocked(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) appContent.setAttribute('aria-hidden', 'true');
    else appContent.removeAttribute('aria-hidden');
  }

  function getFocusableElements() {
    if (!modal) return [];
    return Array.prototype.slice.call(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (element) { return !element.disabled && element.offsetParent !== null; });
  }

  function openModal() {
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    if (openButton) openButton.setAttribute('aria-expanded', 'true');
    setBackgroundBlocked(true);
    modal.classList.remove('is-closing');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    var focusable = getFocusableElements();
    if (focusable.length) focusable[0].focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.add('is-closing');
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    window.setTimeout(function () {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      if (openButton) openButton.setAttribute('aria-expanded', 'false');
      setBackgroundBlocked(false);
      modal.classList.remove('is-closing');
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    }, 240);
  }

  function trapFocus(event) {
    if (!modal || modal.hidden || event.key !== 'Tab') return;
    var focusable = getFocusableElements();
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
  }

  if (openButton) openButton.addEventListener('click', openModal);
  closeTargets.forEach(function (target) { target.addEventListener('click', closeModal); });

  var slider = document.getElementById('text-slider');
  var slides = slider ? Array.prototype.slice.call(slider.querySelectorAll('.reader-slide')) : [];
  var prevButton = slider ? slider.querySelector('.slider-prev') : null;
  var nextButton = slider ? slider.querySelector('.slider-next') : null;
  var currentOutput = document.getElementById('current-slide');
  var totalOutput = document.getElementById('total-slides');
  var progressFill = document.getElementById('progress-fill');
  var chapterDots = slider ? Array.prototype.slice.call(slider.querySelectorAll('.chapter-dot')) : [];
  var currentIndex = 0;
  var touchStartX = null;
  var touchStartY = null;

  function showSlide(index, direction) {
    if (!slides.length) return;
    index = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach(function (slide, slideIndex) {
      slide.hidden = slideIndex !== index;
      slide.classList.remove('from-left');
    });
    if (direction === 'back') slides[index].classList.add('from-left');
    currentIndex = index;

    if (prevButton) prevButton.disabled = currentIndex === 0;
    if (nextButton) nextButton.disabled = currentIndex === slides.length - 1;
    if (currentOutput) currentOutput.textContent = String(currentIndex + 1);
    if (totalOutput) totalOutput.textContent = String(slides.length);
    if (progressFill) progressFill.style.width = (((currentIndex + 1) / slides.length) * 100).toFixed(3) + '%';

    var workIndex = Number(slides[currentIndex].getAttribute('data-work-index'));
    chapterDots.forEach(function (dot, idx) {
      var active = idx === workIndex;
      dot.classList.toggle('is-active', active);
      if (active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function nextSlide() { showSlide(currentIndex + 1, 'forward'); }
  function previousSlide() { showSlide(currentIndex - 1, 'back'); }

  if (prevButton) prevButton.addEventListener('click', previousSlide);
  if (nextButton) nextButton.addEventListener('click', nextSlide);
  chapterDots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      var target = Number(dot.getAttribute('data-jump'));
      showSlide(target, target < currentIndex ? 'back' : 'forward');
    });
  });

  if (slider) {
    slider.addEventListener('touchstart', function (event) {
      if (!event.changedTouches || !event.changedTouches.length) return;
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;
    }, { passive: true });

    slider.addEventListener('touchend', function (event) {
      if (touchStartX === null || !event.changedTouches || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0) nextSlide();
        else previousSlide();
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeModal();
      return;
    }
    trapFocus(event);
    if (modal && !modal.hidden) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      nextSlide();
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      previousSlide();
    } else if (event.key === 'Home') {
      event.preventDefault();
      showSlide(0, 'back');
    } else if (event.key === 'End') {
      event.preventDefault();
      showSlide(slides.length - 1, 'forward');
    }
  });

  showSlide(0, 'forward');
}());
