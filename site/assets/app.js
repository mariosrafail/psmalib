const CATEGORY_DEFINITIONS = [
  { id: 'logotexnia-b', subject: 'Νεοελληνική Λογοτεχνία', grade: 'Β΄ Λυκείου', label: 'Λογοτεχνία Β΄', color: '#355c9a' },
  { id: 'logotexnia-g', subject: 'Νεοελληνική Λογοτεχνία', grade: 'Γ΄ Λυκείου', label: 'Λογοτεχνία Γ΄', color: '#704b8b' },
  { id: 'glossa-b', subject: 'Νεοελληνική Γλώσσα', grade: 'Β΄ Λυκείου', label: 'Γλώσσα Β΄', color: '#245d5d' },
  { id: 'glossa-g', subject: 'Νεοελληνική Γλώσσα', grade: 'Γ΄ Λυκείου', label: 'Γλώσσα Γ΄', color: '#7b4d5a' },
  { id: 'thriskeftika-b', subject: 'Θρησκευτικά', grade: 'Β΄ Λυκείου', label: 'Θρησκευτικά Β΄', color: '#80602c' },
  { id: 'thriskeftika-g', subject: 'Θρησκευτικά', grade: 'Γ΄ Λυκείου', label: 'Θρησκευτικά Γ΄', color: '#396247' }
];

const els = {
  search: document.querySelector('#searchInput'),
  subject: document.querySelector('#subjectFilter'),
  grade: document.querySelector('#gradeFilter'),
  book: document.querySelector('#bookFilter'),
  sort: document.querySelector('#sortFilter'),
  reset: document.querySelector('#resetFilters'),
  categoryTabs: document.querySelector('#categoryTabs'),
  grid: document.querySelector('#catalogGrid'),
  empty: document.querySelector('#emptyState'),
  emptyReset: document.querySelector('#emptyReset'),
  total: document.querySelector('#totalCount'),
  results: document.querySelector('#resultsCount'),
  resultsTitle: document.querySelector('#resultsTitle'),
  template: document.querySelector('#cardTemplate'),
  theme: document.querySelector('#themeToggle'),
  helpButton: document.querySelector('#helpButton'),
  helpDialog: document.querySelector('#helpDialog'),
  closeHelp: document.querySelector('#closeHelp'),
  viewer: document.querySelector('#viewerDialog'),
  frame: document.querySelector('#viewerFrame'),
  viewerTitle: document.querySelector('#viewerTitle'),
  viewerMeta: document.querySelector('#viewerMeta'),
  viewerLoader: document.querySelector('#viewerLoader'),
  closeViewer: document.querySelector('#closeViewer'),
  fullscreen: document.querySelector('#fullscreenViewer'),
  newTab: document.querySelector('#newTabLink'),
  buildStamp: document.querySelector('#buildStamp')
};

const state = {
  items: [],
  activeCategory: 'all',
  favorites: new Set(JSON.parse(localStorage.getItem('psma-favorites') || '[]')),
  collator: new Intl.Collator('el', { sensitivity: 'base', numeric: true })
};

function normalize(value = '') {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('el')
    .replace(/ς/g, 'σ')
    .trim();
}

function categoryFor(item) {
  return CATEGORY_DEFINITIONS.find(category => category.id === item.categoryId) || {
    id: item.categoryId || 'other',
    subject: item.subject || 'Χωρίς μάθημα',
    grade: item.grade || 'Χωρίς τάξη',
    label: 'Χωρίς κατηγορία',
    color: '#596664'
  };
}

function updateBookOptions() {
  const previous = els.book.value;
  const relevant = state.items.filter(item => {
    const subjectOk = els.subject.value === 'all' || item.subject === els.subject.value;
    const gradeOk = els.grade.value === 'all' || item.grade === els.grade.value;
    const categoryOk = state.activeCategory === 'all' || item.categoryId === state.activeCategory;
    return subjectOk && gradeOk && categoryOk;
  });
  const books = [...new Set(relevant.map(item => item.book).filter(Boolean))].sort(state.collator.compare);
  els.book.innerHTML = '<option value="all">Όλα τα βιβλία</option>' + books.map(book => `<option value="${escapeHtml(book)}">${escapeHtml(book)}</option>`).join('');
  els.book.value = books.includes(previous) ? previous : 'all';
}

function matches(item) {
  const query = normalize(els.search.value);
  const searchable = normalize([
    item.title,
    item.description,
    item.subject,
    item.grade,
    item.book,
    ...(item.tags || [])
  ].join(' '));

  return (!query || query.split(/\s+/).every(term => searchable.includes(term)))
    && (els.subject.value === 'all' || item.subject === els.subject.value)
    && (els.grade.value === 'all' || item.grade === els.grade.value)
    && (els.book.value === 'all' || item.book === els.book.value)
    && (state.activeCategory === 'all' || item.categoryId === state.activeCategory);
}

function sorted(items) {
  const result = [...items];
  switch (els.sort.value) {
    case 'title-desc':
      return result.sort((a, b) => state.collator.compare(b.title, a.title));
    case 'newest':
      return result.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || state.collator.compare(a.title, b.title));
    case 'category':
      return result.sort((a, b) => state.collator.compare(categoryFor(a).label, categoryFor(b).label) || state.collator.compare(a.title, b.title));
    default:
      return result.sort((a, b) => state.collator.compare(a.title, b.title));
  }
}

function renderTabs() {
  const counts = Object.fromEntries(CATEGORY_DEFINITIONS.map(category => [category.id, state.items.filter(item => item.categoryId === category.id).length]));
  const allButton = tabButton('all', 'Όλα', state.items.length);
  els.categoryTabs.innerHTML = '';
  els.categoryTabs.append(allButton, ...CATEGORY_DEFINITIONS.map(category => tabButton(category.id, category.label, counts[category.id] || 0)));
}

function tabButton(id, label, count) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'category-tab';
  button.dataset.category = id;
  button.setAttribute('aria-pressed', String(state.activeCategory === id));
  button.innerHTML = `<span>${escapeHtml(label)}</span><b>${count}</b>`;
  button.addEventListener('click', () => {
    state.activeCategory = id;
    document.querySelectorAll('.category-tab').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.category === id)));
    updateBookOptions();
    render();
  });
  return button;
}

function createCard(item) {
  const category = categoryFor(item);
  const card = els.template.content.firstElementChild.cloneNode(true);
  card.style.setProperty('--card-color', category.color);
  card.querySelector('.category-badge').textContent = `${item.subject} · ${item.grade}`;
  card.querySelector('.card-book').textContent = item.book || 'Χωρίς ορισμένο βιβλίο';
  card.querySelector('h3').textContent = item.title;
  const description = card.querySelector('.card-description');
  description.textContent = item.description || 'Διαδραστικό ψηφιακό μαθησιακό αντικείμενο.';
  const tags = card.querySelector('.tag-list');
  (item.tags || []).slice(0, 4).forEach(tag => {
    const span = document.createElement('span');
    span.textContent = tag;
    tags.append(span);
  });
  if (!tags.children.length) tags.remove();
  card.querySelector('.card-version').textContent = item.version ? `Έκδοση ${item.version}` : 'Ψηφιακό αντικείμενο';

  const favorite = card.querySelector('.favorite-button');
  setFavoriteButton(favorite, item.id);
  favorite.addEventListener('click', () => toggleFavorite(item.id, favorite));

  const external = card.querySelector('.external-link');
  external.href = item.url;
  external.setAttribute('aria-label', `Άνοιγμα του «${item.title}» σε νέα καρτέλα`);

  const open = card.querySelector('.open-button');
  open.addEventListener('click', () => openViewer(item));
  return card;
}

function setFavoriteButton(button, id) {
  const active = state.favorites.has(id);
  button.classList.toggle('is-favorite', active);
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', active ? 'Αφαίρεση από τα αγαπημένα' : 'Προσθήκη στα αγαπημένα');
}

function toggleFavorite(id, button) {
  state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
  localStorage.setItem('psma-favorites', JSON.stringify([...state.favorites]));
  setFavoriteButton(button, id);
}

function render() {
  const items = sorted(state.items.filter(matches));
  els.grid.replaceChildren(...items.map(createCard));
  els.empty.hidden = items.length > 0;
  els.grid.hidden = items.length === 0;
  const emptyTitle = els.empty.querySelector('h3');
  const emptyText = els.empty.querySelector('p');
  if (state.items.length === 0) {
    emptyTitle.textContent = 'Η βιβλιοθήκη είναι έτοιμη';
    emptyText.textContent = 'Πρόσθεσε ZIP ή φακέλους στον φάκελο psma/ και κάνε push για να εμφανιστούν εδώ.';
  } else {
    emptyTitle.textContent = 'Δεν βρέθηκαν ΨΜΑ';
    emptyText.textContent = 'Δοκίμασε διαφορετική αναζήτηση ή αφαίρεσε κάποιο φίλτρο.';
  }
  els.results.textContent = `${items.length} ${items.length === 1 ? 'αποτέλεσμα' : 'αποτελέσματα'}`;
  const active = CATEGORY_DEFINITIONS.find(category => category.id === state.activeCategory);
  els.resultsTitle.textContent = active ? `${active.subject} · ${active.grade}` : 'Όλα τα μαθησιακά αντικείμενα';
}

function resetFilters() {
  els.search.value = '';
  els.subject.value = 'all';
  els.grade.value = 'all';
  els.book.value = 'all';
  els.sort.value = 'title-asc';
  state.activeCategory = 'all';
  renderTabs();
  updateBookOptions();
  render();
}

function openViewer(item, updateUrl = true) {
  const category = categoryFor(item);
  els.viewerTitle.textContent = item.title;
  els.viewerMeta.textContent = `${category.subject} · ${category.grade}${item.book ? ` · ${item.book}` : ''}`;
  els.newTab.href = item.url;
  els.viewerLoader.hidden = false;
  els.frame.src = item.url;
  els.viewer.showModal();
  document.body.style.overflow = 'hidden';
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.set('open', item.id);
    history.pushState({ open: item.id }, '', url);
  }
}

function closeViewer(updateUrl = true) {
  if (!els.viewer.open) return;
  els.viewer.close();
  els.frame.src = 'about:blank';
  document.body.style.overflow = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.delete('open');
    history.pushState({}, '', url);
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function setupTheme() {
  const saved = localStorage.getItem('psma-theme');
  const initial = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = initial;
  els.theme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('psma-theme', next);
  });
}

async function loadCatalog() {
  try {
    const response = await fetch(`catalog.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const catalog = await response.json();
    state.items = Array.isArray(catalog.items) ? catalog.items : [];
    els.total.textContent = String(state.items.length);
    els.buildStamp.textContent = catalog.generatedAt ? `Ενημέρωση: ${new Intl.DateTimeFormat('el-GR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(catalog.generatedAt))}` : '';
    renderTabs();
    updateBookOptions();
    render();

    const requestedId = new URL(location.href).searchParams.get('open');
    const requested = state.items.find(item => item.id === requestedId);
    if (requested) openViewer(requested, false);
  } catch (error) {
    console.error(error);
    els.empty.hidden = false;
    els.grid.hidden = true;
    els.empty.querySelector('h3').textContent = 'Ο κατάλογος δεν φορτώθηκε';
    els.empty.querySelector('p').textContent = 'Εκτέλεσε πρώτα npm run build ή έλεγξε ότι υπάρχει το catalog.json.';
  }
}

[els.search, els.subject, els.grade, els.book, els.sort].forEach(element => {
  element.addEventListener(element === els.search ? 'input' : 'change', () => {
    if (element === els.subject || element === els.grade) updateBookOptions();
    render();
  });
});
els.reset.addEventListener('click', resetFilters);
els.emptyReset.addEventListener('click', resetFilters);
els.helpButton.addEventListener('click', () => els.helpDialog.showModal());
els.closeHelp.addEventListener('click', () => els.helpDialog.close());
els.helpDialog.addEventListener('click', event => { if (event.target === els.helpDialog) els.helpDialog.close(); });
els.closeViewer.addEventListener('click', () => closeViewer());
els.viewer.addEventListener('cancel', event => { event.preventDefault(); closeViewer(); });
els.frame.addEventListener('load', () => { if (els.frame.src !== 'about:blank') els.viewerLoader.hidden = true; });
els.fullscreen.addEventListener('click', () => {
  const target = els.viewer.querySelector('.viewer-shell');
  document.fullscreenElement ? document.exitFullscreen() : target.requestFullscreen?.();
});
window.addEventListener('popstate', () => {
  const id = new URL(location.href).searchParams.get('open');
  const item = state.items.find(entry => entry.id === id);
  if (item && !els.viewer.open) openViewer(item, false);
  else if (!id && els.viewer.open) closeViewer(false);
});
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    els.search.focus();
  }
});

setupTheme();
loadCatalog();
