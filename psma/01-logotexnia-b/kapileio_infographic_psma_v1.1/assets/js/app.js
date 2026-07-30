(function () {
  'use strict';

  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var stage = document.getElementById('mainView');
  var appContent = document.getElementById('app-content');
  var infoModal = document.getElementById('info-modal');
  var excerptModal = document.getElementById('excerpt-modal');
  var infoButton = document.querySelector('.info-toggle');
  var prevButton = document.getElementById('prev-page');
  var nextButton = document.getElementById('next-page');
  var excerptNumber = document.getElementById('excerpt-number');
  var excerptMeta = document.getElementById('excerpt-meta');
  var excerptTitle = document.getElementById('excerpt-title');
  var excerptPage = document.getElementById('excerpt-page');
  var excerptSource = document.getElementById('excerpt-source');
  var pageIndicator = document.getElementById('page-indicator');

  var excerpts = {"xrysoxou": {"number": "1", "meta": "Χρυσοχόου Ιφιγένεια", "title": "Ξεριζωμένη Γενιά", "source": "Χρυσοχόου Ιφιγένεια, Ξεριζωμένη Γενιά. Το χρονικό της προσφυγιάς στη Θεσσαλονίκη, Φιλιππότη, Αθήνα 1981, σελ. 147.\nhttps://www.greek-language.gr/digitalResources/literature/education/urban/item.html?iid=2352", "pages": ["\"[...] Καφενέ τον λέγανε, κι ας ήτανε πιο πολύ καπηλειό. Ο μπάρμπα Θαλής, πρόσφυγας απ' την Ανατολή, πρόφτασε απ' τους πρώτους κι έστησε ένα παραγκάκι στη Δημητρίου του Πολιορκητού, κατεβαίνοντας αριστερά προς την Αγίου Δημητρίου. Σε λίγες μέρες έτοιμο το καπηλειό. Στη μέση οι πάγκοι και γύρω-γύρω οι καρέκλες. Πίσω τα βαρέλια με τις κάνουλες χαμηλά προς τα κάτω.\n\nΓρήγορα πήρε να γεμίζει. Σχεδόν όλοι πρόσφυγες. Τακτικοί πελάτες οι ηλικιωμένοι. Κάμποσοι μεσόκοποι και λιγοστοί νέοι άνεργοι.\""]}, "skampardoni": {"number": "2", "meta": "Μαρία Σκαμπαρδώνη", "title": "Μέσα στο καπηλειό", "source": "fractal 2018\nhttps://www.fractalart.gr/mesa-sto-kapileio/", "pages": ["<div class=\"poem\">Μέσα στο καπηλειό\nπάλι εψές τα έπινε.\nΚαι όλα γυρνούσανε\nαπό τη ζάλη του κρασιού.\n\nΠαραπατούσε, τον κρατούσαν\nγια να μην πέσει καταγής.\nΑπό μέσα του πρέπει να είχε φύγει\nαυτή η έρημη η ελπίς.\n\nΜόνος ήταν πάντα,\nμόνη συντροφιά του είχε το ποτό.\nΠοτέ δεν είχε τύχει\nμε άλλους ανθρώπους να τον δω.\n\nΚαι άνθρωποι λένε\nπως χαμένος ήτανε σε σκέψεις,\nκαι μόνος του μονολογούσε,\n‘’φίλε, ποτέ γυναίκα ξανά να μην πιστέψεις.’’</div>"]}, "kousathanas": {"number": "3", "meta": "Κουσαθανάς, Παναγώτης (2025)", "title": "Μποϊλές ο Μποϊκλής", "source": "Κουσαθανάς, Παναγώτης (2025). Μποϊλές ο Μποϊκλής. Αθήνα: Ίνδικτος, σ 15-17.\nκαφέ Yalos, στο παλιό λιμάνι των Φηρών, στη Σαντορίνη\nΦωτογραφία: Ρόμπερτ ΜακΚέιμπ (1955)", "pages": ["(Απόσπασμα)\n[…]\n\nΜπασμένος στα χρόνια και παροπλισμένος πια από τον αγώνα της βιοτής, περνούσε τις μέρες του στα καφενεία και τα βράδια στην ταβέρνα του λιμανιού, μοναχός. Ολομόναχος. Και ιδιόρρυθμος. Ενώ όλα τα τραπέζια έσφυζαν μέσα στην ταβέρνα από τις φωνές και τα γέλια των αντρών, το δικό του σε μιαν απόμερη γωνιά ήταν πάντα σιωπηλό, όταν τον πρωτογνώρισα. Από το στόμα του σπάνια ακουγόταν λέξη, μόνο ο καπνός του τσιγάρου του σαν φουγάρο δεν σταματούσε να βγαίνει πυκνός.", "Όλα ήταν παράξενα και μυστήρια απάνω του. Ακόμη και το κρασί του το παράγγελνε χωρίς μεζέ, μόνο που δίπλα στην καράφα με τη ρετσίνα υπήρχε ένα άλλο συνοδευτικό, κάτι που μέσα στο πανεπιστήμιο της ταβέρνας, όπου εξ απαλών ονύχων, από τα έξι μου κιόλας, μαθήτευα παραγυιουδάκι στρατολογημένο με απώτερο στόχο και μοναδική φιλοδοξία της μητρός μου να εκμάθω το έντιμον των οινοπωλών επάγγελμα, απαγορευόταν διά ροπάλου σε οποιονδήποτε άλλον να παραγγείλει, πλην του Μποϊλέ.", "Αν κάποιος άμαθος νεοφερμένος πελάτης το ζητούσε από άγνοια κι αφέλεια, η παραγγελία του θεωρούνταν βλασφημία κι αγνοούνταν αγενώς και επιδεικτικώς από τον ταβερνιάρη και τον παραγυιό του σαν να μην είχε ποτέ γίνει. Αν όμως επέμενε και πάλι ο άμαθος πελάτης:\n\n-   Παρακαλώ, μπορώ να έχω ένα ποτήρι νερό;\n\nΕ, τότε πια η απόκριση ερχόταν σαν αστροπελέκι.\n\n-   Μέσα ‘δω  νερό δεν έχει, μόνι κρασί, ήταν η κοφτή απάντηση του ταβερνιάρη αλλά και εμού, του μαθητευόμενου παραγυιού, που αντιγράφοντας κατά γράμμα το αφεντικό μου, αφού πρώτα έκοβα με μια λοξή ματιά τον νεοφερμένο από την κορφή ως τα νύχια, υπογράμμιζα σαν κι εκείνον κι εγώ τα λόγια μου κάνοντας  με τον δείκτη του χεριού μου κυκλική κίνηση για να οριοθετήσω το αποκλειστικό βασίλειο της μέθης και της ιδρωτίλας.", "Μέσα σ’ εκείνη τη χαβούζα του κρασιού, μόνο ο ιδρώτας των αντρών απ’ όλα τα μέρη του σώματος ήταν σε αφθονία μαζί με τη ρετσίνα που έρεε ασταμάτητη από τις κάννουλες των βαρελιών για να βγει μεταποιημένη ως ούρος αβέρτα από την ουρήθρα των θαμώνων, αποκλειστικά ανδρών, γυναίκα δεν είχε σχεδόν πατημένο το πόδι της εκεί μέσα. Η αψιά μυρωδιά της ρετσίνας που έκαιγε τη μύτη, αφού πρώτα πότιζε την ταβέρνα και προπαντός το αποχωρητήριό της, κυλούσε ως το ρείθρο του δρόμου κι απ’ εκεί στη νάμμο, για να χυθεί στη θάλασσα, στον οίνοπα πόντο, μεταμορφώνοντας το ανεξάντλητο κύμα σε κρασί κεκραμένο", "με τους πόθους, τις ορμές, τις αγωνίες και τα βάσανα των συμποσιαζομένων, μια θάλασσα κρασί, λες και υπήρχε ποτέ φόβος να υστερήσουν οι τόσες βαρέλες πάνω στις στοίβες του μαγαζιού και χρειάζονταν καβάντζα! Σ’ αυτό το μαγαζί ο νήφων θεός του νερού, ακόμη κι αν καθόταν η μπουκιά στον λαιμό κανενός, ήταν υπό διωγμόν - και το θέμα έληγε πάντα εκεί αναντίρρητα αδιαπραγμάτευτο με τον πελάτη που στραβοκατάπιε να παλεύει μ’ ένα ποτηράκι κρασί να ξαναβρεί, αν τον ξανάβρισκε, τον ρυθμό του ανασασμού του. […]"]}};
  var currentKey = null;
  var currentPage = 0;
  var activeModal = null;
  var lastFocusedElement = null;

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

  function focusableIn(modal) {
    if (!modal) return [];
    return Array.prototype.slice.call(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
  }

  function setBackgroundBlocked(blocked) {
    if (!appContent) return;
    appContent.inert = blocked;
    if (blocked) appContent.setAttribute('aria-hidden', 'true');
    else appContent.removeAttribute('aria-hidden');
  }

  function openModal(modal, trigger) {
    if (!modal) return;
    lastFocusedElement = trigger || document.activeElement;
    activeModal = modal;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.remove('is-closing');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    setBackgroundBlocked(true);
    var focusable = focusableIn(modal);
    if (focusable.length) focusable[0].focus();
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.classList.add('is-closing');
    modal.classList.remove('is-open');
    window.setTimeout(function () {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      modal.classList.remove('is-closing');
      if (modal === infoModal && infoButton) infoButton.setAttribute('aria-expanded', 'false');
      activeModal = null;
      document.body.classList.remove('modal-open');
      setBackgroundBlocked(false);
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    }, 240);
  }

  function renderExcerpt() {
    var item = excerpts[currentKey];
    if (!item) return;
    excerptNumber.textContent = item.number;
    excerptMeta.textContent = item.meta;
    excerptTitle.textContent = item.title;
    excerptPage.innerHTML = item.pages[currentPage];
    excerptSource.textContent = item.source;
    pageIndicator.textContent = (currentPage + 1) + ' / ' + item.pages.length;
    prevButton.disabled = currentPage === 0;
    nextButton.disabled = currentPage === item.pages.length - 1;
  }

  function openExcerpt(key, trigger) {
    currentKey = key;
    currentPage = 0;
    renderExcerpt();
    openModal(excerptModal, trigger);
  }

  if (infoButton) {
    infoButton.addEventListener('click', function () {
      infoButton.setAttribute('aria-expanded', 'true');
      openModal(infoModal, infoButton);
    });
  }

  document.querySelectorAll('[data-excerpt]').forEach(function (button) {
    button.addEventListener('click', function () {
      openExcerpt(button.getAttribute('data-excerpt'), button);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(function (target) {
    target.addEventListener('click', function () { closeModal(infoModal); });
  });
  document.querySelectorAll('[data-close-excerpt]').forEach(function (target) {
    target.addEventListener('click', function () { closeModal(excerptModal); });
  });

  prevButton.addEventListener('click', function () {
    if (currentPage > 0) { currentPage -= 1; renderExcerpt(); }
  });
  nextButton.addEventListener('click', function () {
    var item = excerpts[currentKey];
    if (item && currentPage < item.pages.length - 1) { currentPage += 1; renderExcerpt(); }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && activeModal) {
      closeModal(activeModal);
      return;
    }
    if (activeModal && event.key === 'Tab') {
      var focusable = focusableIn(activeModal);
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    if (activeModal === excerptModal) {
      if (event.key === 'ArrowLeft' && !prevButton.disabled) { event.preventDefault(); prevButton.click(); }
      if (event.key === 'ArrowRight' && !nextButton.disabled) { event.preventDefault(); nextButton.click(); }
    }
  });
}());
