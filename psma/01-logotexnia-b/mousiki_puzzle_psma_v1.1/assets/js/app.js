(function () {
  'use strict';

  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var COLS = 5;
  var ROWS = 3;
  var PIECE_COUNT = COLS * ROWS;
  var BOARD_WIDTH = 1304;
  var BOARD_HEIGHT = 696;
  var CELL_WIDTH = BOARD_WIDTH / COLS;
  var CELL_HEIGHT = BOARD_HEIGHT / ROWS;
  var PIECE_PADDING = 48;
  var TAB_DEPTH = 39;

  var stage = document.getElementById('mainView');
  var board = document.getElementById('puzzle-board');
  var slotGrid = document.getElementById('slot-grid');
  var pieceLayer = document.getElementById('piece-layer');
  var image = document.getElementById('ghost-image');
  var completedImage = document.getElementById('completed-image');
  var progressText = document.getElementById('progress-text');
  var progressFill = document.getElementById('progress-fill');
  var feedback = document.getElementById('feedback');
  var checkButton = document.getElementById('check-button');
  var resetButton = document.getElementById('reset-button');
  var celebrationCanvas = document.getElementById('celebration-canvas');
  var winMessage = document.getElementById('win-message');
  var winClose = document.getElementById('win-close');
  var appContent = document.getElementById('app-content');

  var pieces = [];
  var pieceAtSlot = [];
  var slotOfPiece = [];
  var edges = [];
  var selectedPieceId = null;
  var completed = false;
  var lastFocusedBeforeWin = null;
  var fireworksFrame = 0;
  var fireworksStopTimer = 0;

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

  function seededRandom(seed) {
    var value = seed >>> 0;
    return function () {
      value += 0x6D2B79F5;
      var t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildEdges() {
    var random = seededRandom(24101969);
    edges = [];

    for (var row = 0; row < ROWS; row += 1) {
      for (var col = 0; col < COLS; col += 1) {
        var id = row * COLS + col;
        var top = row === 0 ? 0 : -edges[(row - 1) * COLS + col].bottom;
        var left = col === 0 ? 0 : -edges[row * COLS + col - 1].right;
        var right = col === COLS - 1 ? 0 : (random() > 0.5 ? 1 : -1);
        var bottom = row === ROWS - 1 ? 0 : (random() > 0.5 ? 1 : -1);
        edges[id] = { top: top, right: right, bottom: bottom, left: left };
      }
    }
  }

  function drawTop(ctx, x, y, width, edge) {
    if (!edge) {
      ctx.lineTo(x + width, y);
      return;
    }
    var offset = -edge * TAB_DEPTH;
    ctx.lineTo(x + width * 0.36, y);
    ctx.bezierCurveTo(x + width * 0.39, y, x + width * 0.38, y + offset * 0.18, x + width * 0.38, y + offset * 0.35);
    ctx.bezierCurveTo(x + width * 0.38, y + offset * 0.82, x + width * 0.44, y + offset, x + width * 0.5, y + offset);
    ctx.bezierCurveTo(x + width * 0.56, y + offset, x + width * 0.62, y + offset * 0.82, x + width * 0.62, y + offset * 0.35);
    ctx.bezierCurveTo(x + width * 0.62, y + offset * 0.18, x + width * 0.61, y, x + width * 0.64, y);
    ctx.lineTo(x + width, y);
  }

  function drawRight(ctx, x, y, height, edge) {
    if (!edge) {
      ctx.lineTo(x, y + height);
      return;
    }
    var offset = edge * TAB_DEPTH;
    ctx.lineTo(x, y + height * 0.36);
    ctx.bezierCurveTo(x, y + height * 0.39, x + offset * 0.18, y + height * 0.38, x + offset * 0.35, y + height * 0.38);
    ctx.bezierCurveTo(x + offset * 0.82, y + height * 0.38, x + offset, y + height * 0.44, x + offset, y + height * 0.5);
    ctx.bezierCurveTo(x + offset, y + height * 0.56, x + offset * 0.82, y + height * 0.62, x + offset * 0.35, y + height * 0.62);
    ctx.bezierCurveTo(x + offset * 0.18, y + height * 0.62, x, y + height * 0.61, x, y + height * 0.64);
    ctx.lineTo(x, y + height);
  }

  function drawBottom(ctx, x, y, width, edge) {
    if (!edge) {
      ctx.lineTo(x, y);
      return;
    }
    var offset = edge * TAB_DEPTH;
    ctx.lineTo(x + width * 0.64, y);
    ctx.bezierCurveTo(x + width * 0.61, y, x + width * 0.62, y + offset * 0.18, x + width * 0.62, y + offset * 0.35);
    ctx.bezierCurveTo(x + width * 0.62, y + offset * 0.82, x + width * 0.56, y + offset, x + width * 0.5, y + offset);
    ctx.bezierCurveTo(x + width * 0.44, y + offset, x + width * 0.38, y + offset * 0.82, x + width * 0.38, y + offset * 0.35);
    ctx.bezierCurveTo(x + width * 0.38, y + offset * 0.18, x + width * 0.39, y, x + width * 0.36, y);
    ctx.lineTo(x, y);
  }

  function drawLeft(ctx, x, y, height, edge) {
    if (!edge) {
      ctx.lineTo(x, y);
      return;
    }
    var offset = -edge * TAB_DEPTH;
    ctx.lineTo(x, y + height * 0.64);
    ctx.bezierCurveTo(x, y + height * 0.61, x + offset * 0.18, y + height * 0.62, x + offset * 0.35, y + height * 0.62);
    ctx.bezierCurveTo(x + offset * 0.82, y + height * 0.62, x + offset, y + height * 0.56, x + offset, y + height * 0.5);
    ctx.bezierCurveTo(x + offset, y + height * 0.44, x + offset * 0.82, y + height * 0.38, x + offset * 0.35, y + height * 0.38);
    ctx.bezierCurveTo(x + offset * 0.18, y + height * 0.38, x, y + height * 0.39, x, y + height * 0.36);
    ctx.lineTo(x, y);
  }

  function createPiecePath(ctx, edgeSet) {
    var x = PIECE_PADDING;
    var y = PIECE_PADDING;
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawTop(ctx, x, y, CELL_WIDTH, edgeSet.top);
    drawRight(ctx, x + CELL_WIDTH, y, CELL_HEIGHT, edgeSet.right);
    drawBottom(ctx, x, y + CELL_HEIGHT, CELL_WIDTH, edgeSet.bottom);
    drawLeft(ctx, x, y, CELL_HEIGHT, edgeSet.left);
    ctx.closePath();
  }

  function paintPiece(canvas, pieceId) {
    var ratio = 1.5;
    var cssWidth = Math.ceil(CELL_WIDTH + PIECE_PADDING * 2);
    var cssHeight = Math.ceil(CELL_HEIGHT + PIECE_PADDING * 2);
    canvas.width = Math.ceil(cssWidth * ratio);
    canvas.height = Math.ceil(cssHeight * ratio);
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = cssHeight + 'px';

    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    var row = Math.floor(pieceId / COLS);
    var col = pieceId % COLS;
    createPiecePath(ctx, edges[pieceId]);
    ctx.save();
    ctx.clip();
    ctx.drawImage(
      image,
      PIECE_PADDING - col * CELL_WIDTH,
      PIECE_PADDING - row * CELL_HEIGHT,
      BOARD_WIDTH,
      BOARD_HEIGHT
    );
    ctx.restore();

    createPiecePath(ctx, edges[pieceId]);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(245, 239, 217, 0.88)';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(27, 36, 37, 0.95)';
    ctx.stroke();
  }

  function createSlots() {
    slotGrid.innerHTML = '';
    for (var index = 0; index < PIECE_COUNT; index += 1) {
      var slot = document.createElement('div');
      slot.className = 'puzzle-slot';
      slot.dataset.slot = String(index);
      slotGrid.appendChild(slot);
    }
  }

  function createPieces() {
    pieceLayer.innerHTML = '';
    pieces = [];
    var pieceCssWidth = Math.ceil(CELL_WIDTH + PIECE_PADDING * 2);
    var pieceCssHeight = Math.ceil(CELL_HEIGHT + PIECE_PADDING * 2);

    for (var id = 0; id < PIECE_COUNT; id += 1) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'puzzle-piece';
      button.dataset.piece = String(id);
      button.style.width = pieceCssWidth + 'px';
      button.style.height = pieceCssHeight + 'px';
      button.setAttribute('aria-pressed', 'false');

      var canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      button.appendChild(canvas);
      paintPiece(canvas, id);

      attachPieceEvents(button, id);
      pieceLayer.appendChild(button);
      pieces[id] = button;
    }
  }

  function derangedOrder() {
    var order = [];
    var tries = 0;
    for (var i = 0; i < PIECE_COUNT; i += 1) order.push(i);

    do {
      for (var j = order.length - 1; j > 0; j -= 1) {
        var randomIndex = Math.floor(Math.random() * (j + 1));
        var temp = order[j];
        order[j] = order[randomIndex];
        order[randomIndex] = temp;
      }
      tries += 1;
    } while (order.some(function (pieceId, slot) { return pieceId === slot; }) && tries < 1000);

    if (order.some(function (pieceId, slot) { return pieceId === slot; })) {
      order = order.slice(1).concat(order[0]);
    }
    return order;
  }

  function slotPosition(slot) {
    return {
      left: (slot % COLS) * CELL_WIDTH - PIECE_PADDING,
      top: Math.floor(slot / COLS) * CELL_HEIGHT - PIECE_PADDING
    };
  }

  function setPiecePosition(pieceId, slot, immediate) {
    var piece = pieces[pieceId];
    var position = slotPosition(slot);
    if (immediate) piece.style.transition = 'none';
    piece.style.left = position.left + 'px';
    piece.style.top = position.top + 'px';
    piece.style.zIndex = String(20 + Math.floor(slot / COLS));
    if (immediate) {
      piece.offsetHeight;
      piece.style.transition = '';
    }
    updatePieceLabel(pieceId);
  }

  function updatePieceLabel(pieceId) {
    var slot = slotOfPiece[pieceId];
    if (typeof slot !== 'number') return;
    var row = Math.floor(slot / COLS) + 1;
    var col = (slot % COLS) + 1;
    var correct = slot === pieceId;
    var selected = selectedPieceId === pieceId;
    var label = 'Κομμάτι ' + (pieceId + 1) + ' από ' + PIECE_COUNT + '. Θέση: σειρά ' + row + ', στήλη ' + col + '. ';
    label += correct ? 'Είναι στη σωστή θέση.' : 'Δεν είναι ακόμη στη σωστή θέση.';
    if (selected) label += ' Είναι επιλεγμένο.';
    pieces[pieceId].setAttribute('aria-label', label);
    pieces[pieceId].setAttribute('aria-pressed', selected ? 'true' : 'false');
  }

  function setFeedback(message, type) {
    feedback.textContent = message;
    feedback.classList.remove('success', 'warning');
    if (type) feedback.classList.add(type);
  }

  function clearSelection() {
    if (selectedPieceId !== null && pieces[selectedPieceId]) {
      pieces[selectedPieceId].classList.remove('selected');
      pieces[selectedPieceId].setAttribute('aria-pressed', 'false');
      updatePieceLabel(selectedPieceId);
    }
    selectedPieceId = null;
  }

  function selectPiece(pieceId) {
    clearSelection();
    selectedPieceId = pieceId;
    pieces[pieceId].classList.add('selected');
    updatePieceLabel(pieceId);
    setFeedback('Επίλεξες ένα κομμάτι. Επίλεξε τώρα το κομμάτι με το οποίο θέλεις να αλλάξει θέση.', 'warning');
  }

  function correctCount() {
    var count = 0;
    for (var id = 0; id < PIECE_COUNT; id += 1) {
      if (slotOfPiece[id] === id) count += 1;
    }
    return count;
  }

  function updateProgress() {
    var count = correctCount();
    progressText.textContent = count + ' / ' + PIECE_COUNT;
    progressFill.style.width = ((count / PIECE_COUNT) * 100) + '%';
  }

  function lockCorrectPieces() {
    var newlyLocked = 0;
    for (var id = 0; id < PIECE_COUNT; id += 1) {
      var isCorrect = slotOfPiece[id] === id;
      var wasLocked = pieces[id].classList.contains('locked');
      pieces[id].classList.toggle('locked', isCorrect);
      pieces[id].setAttribute('aria-disabled', isCorrect ? 'true' : 'false');
      if (isCorrect && !wasLocked) newlyLocked += 1;
      updatePieceLabel(id);
    }
    updateProgress();
    return newlyLocked;
  }

  function attemptSwap(pieceId, targetSlot) {
    if (completed) return;
    var currentSlot = slotOfPiece[pieceId];
    if (currentSlot === targetSlot) {
      setPiecePosition(pieceId, currentSlot, false);
      clearSelection();
      return;
    }

    var targetPieceId = pieceAtSlot[targetSlot];
    if (pieces[targetPieceId].classList.contains('locked')) {
      setPiecePosition(pieceId, currentSlot, false);
      clearSelection();
      setFeedback('Αυτό το κομμάτι είναι ήδη στη σωστή θέση και παραμένει σταθερό.', 'warning');
      return;
    }

    pieceAtSlot[currentSlot] = targetPieceId;
    pieceAtSlot[targetSlot] = pieceId;
    slotOfPiece[pieceId] = targetSlot;
    slotOfPiece[targetPieceId] = currentSlot;

    clearSelection();
    setPiecePosition(pieceId, targetSlot, false);
    setPiecePosition(targetPieceId, currentSlot, false);

    window.setTimeout(function () {
      var newlyLocked = lockCorrectPieces();
      var count = correctCount();
      if (count === PIECE_COUNT) {
        finishPuzzle();
      } else if (newlyLocked > 0) {
        setFeedback('Σωστά! ' + (newlyLocked === 1 ? 'Ένα νέο κομμάτι κλείδωσε' : newlyLocked + ' νέα κομμάτια κλείδωσαν') + ' στη θέση του.', 'success');
      } else {
        setFeedback('Τα κομμάτια άλλαξαν θέση. Συνέχισε την προσπάθεια.', 'warning');
      }
    }, 285);
  }

  function handleTap(pieceId) {
    if (completed) return;
    if (pieces[pieceId].classList.contains('locked')) {
      setFeedback('Το συγκεκριμένο κομμάτι βρίσκεται ήδη στη σωστή θέση.', 'success');
      return;
    }

    if (selectedPieceId === null) {
      selectPiece(pieceId);
      return;
    }

    if (selectedPieceId === pieceId) {
      clearSelection();
      setFeedback('Η επιλογή ακυρώθηκε. Επίλεξε ένα κομμάτι για να ξεκινήσεις.', 'warning');
      return;
    }

    attemptSwap(selectedPieceId, slotOfPiece[pieceId]);
  }

  function stageScale() {
    var rect = stage.getBoundingClientRect();
    return rect.width / DESIGN_WIDTH;
  }

  function attachPieceEvents(piece, pieceId) {
    var dragState = null;

    piece.addEventListener('pointerdown', function (event) {
      if (completed || piece.classList.contains('locked')) return;
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();

      var scale = stageScale();
      var currentSlot = slotOfPiece[pieceId];
      var position = slotPosition(currentSlot);
      dragState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: position.left,
        startTop: position.top,
        moved: false,
        scale: scale
      };

      piece.setPointerCapture(event.pointerId);
      piece.classList.add('dragging');
      piece.style.transition = 'none';
    });

    piece.addEventListener('pointermove', function (event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      var dx = (event.clientX - dragState.startX) / dragState.scale;
      var dy = (event.clientY - dragState.startY) / dragState.scale;
      if (Math.abs(dx) + Math.abs(dy) > 7) dragState.moved = true;
      if (!dragState.moved) return;
      piece.style.left = (dragState.startLeft + dx) + 'px';
      piece.style.top = (dragState.startTop + dy) + 'px';
    });

    function endPointer(event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      var state = dragState;
      dragState = null;
      piece.classList.remove('dragging');
      piece.style.transition = '';
      try { piece.releasePointerCapture(event.pointerId); } catch (error) { /* no-op */ }

      if (!state.moved) {
        setPiecePosition(pieceId, slotOfPiece[pieceId], false);
        handleTap(pieceId);
        return;
      }

      var boardRect = board.getBoundingClientRect();
      var scale = stageScale();
      var localX = (event.clientX - boardRect.left) / scale;
      var localY = (event.clientY - boardRect.top) / scale;

      if (localX < 0 || localY < 0 || localX >= BOARD_WIDTH || localY >= BOARD_HEIGHT) {
        setPiecePosition(pieceId, slotOfPiece[pieceId], false);
        clearSelection();
        setFeedback('Άφησε το κομμάτι μέσα στην περιοχή του παζλ.', 'warning');
        return;
      }

      var col = Math.min(COLS - 1, Math.floor(localX / CELL_WIDTH));
      var row = Math.min(ROWS - 1, Math.floor(localY / CELL_HEIGHT));
      attemptSwap(pieceId, row * COLS + col);
    }

    piece.addEventListener('pointerup', endPointer);
    piece.addEventListener('pointercancel', function (event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      dragState = null;
      piece.classList.remove('dragging');
      piece.style.transition = '';
      setPiecePosition(pieceId, slotOfPiece[pieceId], false);
    });

    piece.addEventListener('click', function (event) {
      if (event.detail === 0) handleTap(pieceId);
    });
  }

  function shufflePuzzle() {
    completed = false;
    clearSelection();
    board.classList.remove('completed');
    hideWinMessage();
    stopFireworks();

    var order = derangedOrder();
    pieceAtSlot = order.slice();
    slotOfPiece = new Array(PIECE_COUNT);

    order.forEach(function (pieceId, slot) {
      slotOfPiece[pieceId] = slot;
    });

    for (var id = 0; id < PIECE_COUNT; id += 1) {
      pieces[id].classList.remove('locked', 'wrong-flash', 'selected');
      pieces[id].removeAttribute('aria-disabled');
      setPiecePosition(id, slotOfPiece[id], true);
    }

    updateProgress();
    setFeedback('Σύρε τα κομμάτια ή επίλεξε δύο διαδοχικά για να αλλάξουν θέση. Τα σωστά κομμάτια κλειδώνουν αυτόματα.', '');
  }

  function checkPuzzle() {
    if (completed) {
      setFeedback('Το παζλ έχει ολοκληρωθεί σωστά!', 'success');
      return;
    }

    clearSelection();
    var count = correctCount();
    pieces.forEach(function (piece, id) {
      if (slotOfPiece[id] !== id) {
        piece.classList.remove('wrong-flash');
        piece.offsetHeight;
        piece.classList.add('wrong-flash');
        window.setTimeout(function () { piece.classList.remove('wrong-flash'); }, 500);
      }
    });

    if (count === 0) {
      setFeedback('Κανένα κομμάτι δεν βρίσκεται ακόμη στη σωστή θέση. Παρατήρησε προσεκτικά τις γραμμές και τα χρώματα.', 'warning');
    } else {
      setFeedback('Έχεις τοποθετήσει σωστά ' + count + ' από τα ' + PIECE_COUNT + ' κομμάτια. Συνέχισε!', 'success');
    }
  }

  function finishPuzzle() {
    if (completed) return;
    completed = true;
    clearSelection();
    updateProgress();
    setFeedback('Μπράβο! Όλα τα κομμάτια τοποθετήθηκαν σωστά.', 'success');

    window.setTimeout(function () {
      board.classList.add('completed');
      showWinMessage();
      startFireworks();
    }, 350);
  }

  function setWinBackgroundBlocked(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) appContent.setAttribute('aria-hidden', 'true');
    else appContent.removeAttribute('aria-hidden');
  }

  function showWinMessage() {
    lastFocusedBeforeWin = document.activeElement;
    winMessage.hidden = false;
    winMessage.setAttribute('aria-hidden', 'false');
    setWinBackgroundBlocked(true);
    window.setTimeout(function () { winClose.focus(); }, 30);
  }

  function hideWinMessage() {
    if (!winMessage || winMessage.hidden) return;
    winMessage.hidden = true;
    winMessage.setAttribute('aria-hidden', 'true');
    setWinBackgroundBlocked(false);
    if (lastFocusedBeforeWin && typeof lastFocusedBeforeWin.focus === 'function') {
      lastFocusedBeforeWin.focus();
    }
  }

  function startFireworks() {
    stopFireworks();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    celebrationCanvas.classList.add('active');
    var ctx = celebrationCanvas.getContext('2d');
    var particles = [];
    var colors = ['#ffd166', '#a9d4bf', '#d96b62', '#7fd1c7', '#f3a847', '#c9a8d8', '#ffffff'];
    var startTime = performance.now();
    var lastBurst = 0;

    function burst(x, y) {
      var count = 58;
      for (var i = 0; i < count; i += 1) {
        var angle = (Math.PI * 2 * i / count) + Math.random() * 0.16;
        var speed = 3.5 + Math.random() * 6.5;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 0.055 + Math.random() * 0.035,
          drag: 0.985,
          life: 82 + Math.random() * 42,
          maxLife: 124,
          size: 2.5 + Math.random() * 3.5,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    function frame(now) {
      var elapsed = now - startTime;
      ctx.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      ctx.globalCompositeOperation = 'lighter';

      if (elapsed - lastBurst > 420 && elapsed < 4800) {
        lastBurst = elapsed;
        burst(190 + Math.random() * 1540, 150 + Math.random() * 470);
      }

      for (var i = particles.length - 1; i >= 0; i -= 1) {
        var particle = particles[i];
        particle.vx *= particle.drag;
        particle.vy = particle.vy * particle.drag + particle.gravity;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 1;

        if (particle.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (elapsed < 6200 || particles.length) {
        fireworksFrame = requestAnimationFrame(frame);
      } else {
        celebrationCanvas.classList.remove('active');
        ctx.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      }
    }

    burst(430, 300);
    burst(1490, 280);
    fireworksFrame = requestAnimationFrame(frame);
    fireworksStopTimer = window.setTimeout(stopFireworks, 8500);
  }

  function stopFireworks() {
    if (fireworksFrame) cancelAnimationFrame(fireworksFrame);
    if (fireworksStopTimer) clearTimeout(fireworksStopTimer);
    fireworksFrame = 0;
    fireworksStopTimer = 0;
    if (celebrationCanvas) {
      celebrationCanvas.classList.remove('active');
      var ctx = celebrationCanvas.getContext('2d');
      ctx.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    }
  }

  checkButton.addEventListener('click', checkPuzzle);
  resetButton.addEventListener('click', shufflePuzzle);
  winClose.addEventListener('click', hideWinMessage);

  /* Information and help modals — same interaction pattern as the project master. */
  var activeModalController = null;

  function setModalBackgroundBlocked(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) appContent.setAttribute('aria-hidden', 'true');
    else appContent.removeAttribute('aria-hidden');
  }

  function createModalController(modalId, openSelector, closeAttribute) {
    var modal = document.getElementById(modalId);
    var openButton = document.querySelector(openSelector);
    var closeTargets = modal ? modal.querySelectorAll('[' + closeAttribute + ']') : [];
    var lastFocusedElement = null;

    function getFocusableElements() {
      if (!modal) return [];
      return Array.prototype.slice.call(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
        .filter(function (element) { return !element.disabled && element.offsetParent !== null; });
    }

    function openModal() {
      if (!modal || !openButton || !winMessage.hidden) return;
      if (activeModalController && activeModalController !== controller) {
        activeModalController.close(true);
      }
      lastFocusedElement = document.activeElement;
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      openButton.setAttribute('aria-expanded', 'true');
      setModalBackgroundBlocked(true);
      modal.classList.remove('is-closing');
      document.body.classList.add('modal-open');
      activeModalController = controller;
      var focusable = getFocusableElements();
      if (focusable.length) focusable[0].focus();
    }

    function closeModal(immediate) {
      if (!modal || modal.hidden) return;
      var finish = function () {
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        if (openButton) openButton.setAttribute('aria-expanded', 'false');
        modal.classList.remove('is-closing');
        if (activeModalController === controller) {
          activeModalController = null;
          setModalBackgroundBlocked(false);
          document.body.classList.remove('modal-open');
        }
        if (!immediate && lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
          lastFocusedElement.focus();
        }
      };

      if (immediate) {
        finish();
      } else {
        modal.classList.add('is-closing');
        window.setTimeout(finish, 220);
      }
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

    var controller = {
      open: openModal,
      close: closeModal,
      trapFocus: trapFocus,
      isOpen: function () { return Boolean(modal && !modal.hidden); }
    };

    if (openButton) openButton.addEventListener('click', openModal);
    Array.prototype.forEach.call(closeTargets, function (target) {
      target.addEventListener('click', function () { closeModal(false); });
    });

    return controller;
  }

  var helpModalController = createModalController('help-modal', '.help-toggle', 'data-close-help');
  var infoModalController = createModalController('info-modal', '.info-toggle', 'data-close-modal');

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (activeModalController) activeModalController.close(false);
      else if (!winMessage.hidden) hideWinMessage();
      else clearSelection();
      return;
    }
    if (activeModalController) activeModalController.trapFocus(event);
  });

  function initialise() {
    buildEdges();
    createSlots();
    createPieces();
    shufflePuzzle();
  }

  if (image.complete && image.naturalWidth) {
    initialise();
  } else {
    image.addEventListener('load', initialise, { once: true });
    image.addEventListener('error', function () {
      setFeedback('Δεν ήταν δυνατή η φόρτωση της εικόνας του παζλ.', 'warning');
    }, { once: true });
  }

  completedImage.addEventListener('dragstart', function (event) { event.preventDefault(); });
}());
