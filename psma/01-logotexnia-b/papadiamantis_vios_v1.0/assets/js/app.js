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

  var events = [
    { year: '1851', text: 'γέννηση (Σκιάθος)', short: 'Γέννηση στη Σκιάθο', type: 'Βίος', kind: 'life', color: '#7b2f3b' },
    { year: '1872', text: 'έμεινε μερικούς μήνες στο Άγιο Όρος', short: 'Μήνες στο Άγιο Όρος', type: 'Βίος', kind: 'life', color: '#7b2f3b' },
    { year: '1874', text: 'απολυτήριο Γυμνασίου', short: 'Απολυτήριο Γυμνασίου', type: 'Βίος', kind: 'life', color: '#7b2f3b' },
    { year: '1879', text: 'Η Μετανάστις', short: 'Η Μετανάστις', type: 'Έργο', kind: 'work', color: '#5d576d' },
    { year: '1882', text: 'Οι έμποροι των εθνών', short: 'Οι έμποροι των εθνών', type: 'Έργο', kind: 'work', color: '#5d576d' },
    { year: '1884', text: 'Η Γυφτοπούλα', short: 'Η Γυφτοπούλα', type: 'Έργο', kind: 'work', color: '#5d576d' },
    { year: '1892-1897', text: 'τακτικός συνεργάτης στην εφημερίδα Ακρόπολις', short: 'Συνεργάτης στην Ακρόπολις', type: 'Πορεία', kind: 'career', color: '#31666a' },
    { year: '1903', text: 'δημοσιεύει από τη Σκιάθο τη Φόνισσα στο περιοδικό Παναθήναια', short: 'Δημοσιεύει τη Φόνισσα', type: 'Έργο', kind: 'work', color: '#5d576d' },
    { year: '1908', text: 'γιορτάζεται στον “Παρνασσό” η 25ετηρίδα του στα ελληνικά γράμματα', short: '25ετηρίδα στον “Παρνασσό”', type: 'Πορεία', kind: 'career', color: '#31666a' },
    { year: '1911', text: 'Θάνατος (Σκιάθος)', short: 'Θάνατος στη Σκιάθο', type: 'Βίος', kind: 'life', color: '#7b2f3b' }
  ];

  var timeline = document.getElementById('timeline');
  var detailPanel = document.getElementById('detail-panel');
  var detailType = document.getElementById('detail-type');
  var detailYear = document.getElementById('detail-year');
  var detailText = document.getElementById('detail-text');

  function showEvent(index, focusPanel) {
    var item = events[index];
    var buttons = timeline.querySelectorAll('.timeline-node');
    buttons.forEach(function (button, buttonIndex) {
      var active = buttonIndex === index;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    detailPanel.style.setProperty('--detail-color', item.color);
    detailType.textContent = item.type;
    detailYear.textContent = item.year;
    detailText.textContent = item.text;
    if (focusPanel) detailPanel.focus({ preventScroll: true });
  }

  events.forEach(function (item, index) {
    var wrapper = document.createElement('div');
    wrapper.className = 'timeline-item';
    wrapper.setAttribute('role', 'listitem');
    wrapper.style.setProperty('--item-color', item.color);

    var button = document.createElement('button');
    button.className = 'timeline-node';
    button.type = 'button';
    button.setAttribute('aria-label', item.year + ': ' + item.text);
    button.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
    button.innerHTML = '<span class="year">' + item.year + '</span><span class="summary">' + item.short + '</span>';
    button.addEventListener('click', function () { showEvent(index, false); });
    button.addEventListener('keydown', function (event) {
      var nextIndex = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = Math.min(events.length - 1, index + 1);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = Math.max(0, index - 1);
      if (nextIndex !== null && nextIndex !== index) {
        event.preventDefault();
        timeline.querySelectorAll('.timeline-node')[nextIndex].focus();
        showEvent(nextIndex, false);
      }
    });

    wrapper.appendChild(button);
    timeline.appendChild(wrapper);
  });
  showEvent(0, false);

  var one = document.getElementById('station-one');
  var two = document.getElementById('station-two');
  var save = document.getElementById('save-notes');
  var reset = document.getElementById('reset-notes');
  var feedback = document.getElementById('save-feedback');
  var storageKey = 'papadiamantis-extra-stations-v1';

  function readNotes() {
    try {
      var stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
      one.value = stored.one || '';
      two.value = stored.two || '';
    } catch (error) {
      one.value = '';
      two.value = '';
    }
  }

  function setFeedback(message, success) {
    feedback.textContent = message;
    feedback.classList.toggle('is-success', Boolean(success));
    window.clearTimeout(setFeedback.timer);
    setFeedback.timer = window.setTimeout(function () {
      feedback.textContent = 'Οι σημειώσεις αποθηκεύονται μόνο σε αυτή τη συσκευή.';
      feedback.classList.remove('is-success');
    }, 2800);
  }

  save.addEventListener('click', function () {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ one: one.value.trim(), two: two.value.trim() }));
      setFeedback('Οι δύο σταθμοί αποθηκεύτηκαν.', true);
    } catch (error) {
      setFeedback('Δεν ήταν δυνατή η αποθήκευση σε αυτή τη συσκευή.', false);
    }
  });

  reset.addEventListener('click', function () {
    one.value = '';
    two.value = '';
    try { localStorage.removeItem(storageKey); } catch (error) {}
    setFeedback('Οι σημειώσεις διαγράφηκαν.', true);
    one.focus();
  });

  readNotes();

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
    return Array.prototype.slice.call(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (element) { return !element.disabled && element.offsetParent !== null; });
  }

  function openModal() {
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    openButton.setAttribute('aria-expanded', 'true');
    setBackgroundBlocked(true);
    modal.classList.remove('is-closing');
    document.body.classList.add('modal-open');
    var focusable = getFocusableElements();
    if (focusable.length) focusable[0].focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.classList.add('is-closing');
    document.body.classList.remove('modal-open');
    window.setTimeout(function () {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      openButton.setAttribute('aria-expanded', 'false');
      setBackgroundBlocked(false);
      modal.classList.remove('is-closing');
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    }, 220);
  }

  function trapFocus(event) {
    if (modal.hidden || event.key !== 'Tab') return;
    var focusable = getFocusableElements();
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  openButton.addEventListener('click', openModal);
  closeTargets.forEach(function (target) { target.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { closeModal(); return; }
    trapFocus(event);
  });
}());
