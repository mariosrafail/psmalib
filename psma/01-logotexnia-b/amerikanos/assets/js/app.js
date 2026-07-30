(function () {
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
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitStage);
  }

  var modal = document.getElementById('info-modal');
  var openButton = document.querySelector('.info-toggle');
  var closeTargets = document.querySelectorAll('[data-close-modal]');
  var appContent = document.getElementById('app-content');
  var lastFocusedElement = null;

  function setBackgroundBlocked(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) {
      appContent.setAttribute('aria-hidden', 'true');
    } else {
      appContent.removeAttribute('aria-hidden');
    }
  }

  function getFocusableElements() {
    if (!modal) return [];
    return Array.prototype.slice.call(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (element) {
        return !element.disabled && element.offsetParent !== null;
      });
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
    if (focusable.length) {
      focusable[0].focus();
    }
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
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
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

  if (openButton) {
    openButton.addEventListener('click', openModal);
  }

  closeTargets.forEach(function (target) {
    target.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeModal();
      return;
    }
    trapFocus(event);
  });
}());

(function () {
  var answerBank = document.getElementById('answer-bank');
  if (!answerBank) return;

  var tokens = Array.prototype.slice.call(document.querySelectorAll('.answer-token'));
  var zones = Array.prototype.slice.call(document.querySelectorAll('.drop-zone'));
  var checkButton = document.getElementById('check-btn');
  var resetButton = document.getElementById('reset-btn');
  var feedback = document.getElementById('feedback');
  var selectedToken = null;
  var draggedToken = null;

  function shuffleTokens() {
    var shuffled = tokens.slice();
    for (var i = shuffled.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var temporary = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = temporary;
    }
    shuffled.forEach(function (token) {
      answerBank.appendChild(token);
    });
  }

  function setFeedback(message, stateClass) {
    feedback.textContent = message;
    feedback.className = 'feedback' + (stateClass ? ' ' + stateClass : '');
  }

  function clearEvaluation(zone) {
    zone.classList.remove('correct', 'incorrect', 'locked');
    var token = zone.querySelector('.answer-token');
    if (token) {
      token.draggable = true;
      token.disabled = false;
    }
  }

  function clearAllEvaluation() {
    zones.forEach(clearEvaluation);
    feedback.className = 'feedback';
  }

  function deselectToken() {
    if (selectedToken) {
      selectedToken.classList.remove('selected');
      selectedToken.setAttribute('aria-pressed', 'false');
    }
    selectedToken = null;
  }

  function selectToken(token) {
    if (!token || token.disabled) return;
    if (selectedToken === token) {
      deselectToken();
      setFeedback('Η επιλογή ακυρώθηκε. Επίλεξε άλλο στοιχείο ή σύρε το στο κατάλληλο κενό.', '');
      return;
    }
    deselectToken();
    selectedToken = token;
    token.classList.add('selected');
    token.setAttribute('aria-pressed', 'true');
    setFeedback('Επιλέχθηκε: «' + token.textContent.trim() + '». Πάτησε τώρα στο κατάλληλο κενό.', 'is-warning');
  }

  function returnTokenToBank(token) {
    if (!token || token.disabled) return;
    var parentZone = token.closest('.drop-zone');
    if (parentZone) {
      parentZone.classList.remove('has-token');
      clearEvaluation(parentZone);
    }
    answerBank.appendChild(token);
    token.classList.remove('selected');
    token.setAttribute('aria-pressed', 'false');
    token.draggable = true;
  }

  function placeToken(token, zone) {
    if (!token || !zone || zone.classList.contains('locked') || token.disabled) return;

    var sourceZone = token.closest('.drop-zone');
    if (sourceZone && sourceZone !== zone) {
      sourceZone.classList.remove('has-token');
      clearEvaluation(sourceZone);
    }

    var existingToken = zone.querySelector('.answer-token');
    if (existingToken && existingToken !== token) {
      returnTokenToBank(existingToken);
    }

    clearEvaluation(zone);
    zone.appendChild(token);
    zone.classList.add('has-token');
    token.classList.remove('selected');
    token.setAttribute('aria-pressed', 'false');
    selectedToken = null;
    setFeedback('Το στοιχείο τοποθετήθηκε. Συνέχισε με τις υπόλοιπες αντιστοιχίσεις.', '');
  }

  tokens.forEach(function (token) {
    token.setAttribute('aria-pressed', 'false');

    token.addEventListener('click', function (event) {
      event.stopPropagation();
      if (token.closest('.drop-zone')) {
        returnTokenToBank(token);
        setFeedback('Το στοιχείο επέστρεψε στη λίστα. Μπορείς να το τοποθετήσεις ξανά.', '');
        return;
      }
      selectToken(token);
    });

    token.addEventListener('dragstart', function (event) {
      if (token.disabled) {
        event.preventDefault();
        return;
      }
      draggedToken = token;
      deselectToken();
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', token.dataset.id);
      window.setTimeout(function () {
        token.classList.add('is-dragging');
      }, 0);
    });

    token.addEventListener('dragend', function () {
      token.classList.remove('is-dragging');
      draggedToken = null;
      zones.forEach(function (zone) {
        zone.classList.remove('drag-over');
      });
      answerBank.classList.remove('drag-over');
    });
  });

  zones.forEach(function (zone) {
    zone.addEventListener('click', function () {
      if (zone.classList.contains('locked')) return;
      if (selectedToken) {
        placeToken(selectedToken, zone);
      }
    });

    zone.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      zone.click();
    });

    zone.addEventListener('dragover', function (event) {
      if (zone.classList.contains('locked')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', function () {
      zone.classList.remove('drag-over');
    });

    zone.addEventListener('drop', function (event) {
      event.preventDefault();
      zone.classList.remove('drag-over');
      if (draggedToken) {
        placeToken(draggedToken, zone);
      }
    });
  });

  answerBank.addEventListener('dragover', function (event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    answerBank.classList.add('drag-over');
  });

  answerBank.addEventListener('dragleave', function (event) {
    if (!answerBank.contains(event.relatedTarget)) {
      answerBank.classList.remove('drag-over');
    }
  });

  answerBank.addEventListener('drop', function (event) {
    event.preventDefault();
    answerBank.classList.remove('drag-over');
    if (draggedToken) {
      returnTokenToBank(draggedToken);
      setFeedback('Το στοιχείο επέστρεψε στη λίστα.', '');
    }
  });

  checkButton.addEventListener('click', function () {
    deselectToken();
    clearAllEvaluation();

    var filled = 0;
    var correct = 0;

    zones.forEach(function (zone) {
      var token = zone.querySelector('.answer-token');
      if (!token) return;
      filled += 1;
      if (token.dataset.id === zone.dataset.answer) {
        correct += 1;
        zone.classList.add('correct', 'locked');
        token.draggable = false;
        token.disabled = true;
      } else {
        zone.classList.add('incorrect');
      }
    });

    if (filled < zones.length) {
      setFeedback('Έχεις συμπληρώσει ' + filled + ' από τις ' + zones.length + ' αντιστοιχίσεις. Συμπλήρωσε πρώτα όλα τα κενά.', 'is-warning');
      return;
    }

    if (correct === zones.length) {
      setFeedback('Μπράβο! Όλες οι αντιστοιχίσεις είναι σωστές (' + correct + '/' + zones.length + ').', 'is-success');
      return;
    }

    setFeedback('Σωστές αντιστοιχίσεις: ' + correct + '/' + zones.length + '. Οι σωστές κλειδώθηκαν· διόρθωσε όσες επισημαίνονται με κόκκινο και έλεγξε ξανά.', 'is-error');
  });

  resetButton.addEventListener('click', function () {
    deselectToken();
    zones.forEach(function (zone) {
      var token = zone.querySelector('.answer-token');
      if (token) {
        token.disabled = false;
        token.draggable = true;
        answerBank.appendChild(token);
      }
      zone.className = 'drop-zone';
    });
    tokens.forEach(function (token) {
      token.disabled = false;
      token.draggable = true;
      token.classList.remove('selected', 'is-dragging');
      token.setAttribute('aria-pressed', 'false');
    });
    shuffleTokens();
    setFeedback('Η δραστηριότητα επαναφέρθηκε. Αντιστοίχισε ξανά όλα τα στοιχεία.', '');
  });

  shuffleTokens();
}());
