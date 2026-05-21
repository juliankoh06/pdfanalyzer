/**
 * DOM updates and UI state for the PDF analyzer app.
 */

const STAT_CARDS = [
  { key: 'totalWords', label: 'Word count', icon: 'words', format: (v) => v.toLocaleString() },
  { key: 'totalCharacters', label: 'Character count', icon: 'chars', format: (v) => v.toLocaleString() },
  { key: 'pageCount', label: 'Page count', icon: 'pages', format: (v) => v.toLocaleString() },
  { key: 'imageCount', label: 'Image count', icon: 'images', format: (v) => v.toLocaleString() },
];

const ICONS = {
  words: '<path d="M4 7h16M4 12h10M4 17h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chars: '<rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  pages: '<path d="M6 2h9l5 5v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M14 2v6h6" stroke="currentColor" stroke-width="2"/>',
  images: '<rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="8.5" cy="10.5" r="1.5" fill="currentColor"/><path d="M21 17l-5-5-4 4-2-2-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};

/**
 * @param {string} id
 * @returns {HTMLElement}
 */
export function $(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el;
}

/**
 * @param {import('./pdfAnalyzer.js').AnalysisResult} result
 */
export function showFileMeta(result) {
  const meta = $('file-meta');
  meta.classList.remove('hidden');

  const rows = document.createDocumentFragment();

  const fileRow = document.createElement('div');
  fileRow.className = 'file-meta-row';
  const fileLabel = document.createElement('span');
  fileLabel.className = 'file-meta-label';
  fileLabel.textContent = 'File';
  const fileValue = document.createElement('span');
  fileValue.className = 'file-meta-value';
  fileValue.textContent = result.fileName;
  fileValue.title = result.fileName;
  fileRow.append(fileLabel, fileValue);
  rows.appendChild(fileRow);

  const sizeRow = document.createElement('div');
  sizeRow.className = 'file-meta-row';
  const sizeLabel = document.createElement('span');
  sizeLabel.className = 'file-meta-label';
  sizeLabel.textContent = 'Size';
  const sizeValue = document.createElement('span');
  sizeValue.className = 'file-meta-value';
  sizeValue.textContent = result.fileSizeFormatted;
  sizeRow.append(sizeLabel, sizeValue);
  rows.appendChild(sizeRow);

  if (result.largeFileWarning) {
    const warn = document.createElement('p');
    warn.className = 'file-meta-warning';
    warn.textContent = 'Large file — analysis may take longer.';
    rows.appendChild(warn);
  }

  meta.replaceChildren(rows);
}

/**
 * @param {boolean} visible
 */
export function setProgressVisible(visible) {
  $('progress-panel').classList.toggle('hidden', !visible);
}

/**
 * @param {number} percent
 * @param {string} detail
 */
export function updateProgress(percent, detail) {
  const clamped = Math.min(100, Math.max(0, percent));
  $('progress-percent').textContent = `${clamped}%`;
  $('progress-bar').style.width = `${clamped}%`;
  $('progress-detail').textContent = detail;
}

/**
 * @param {string | null} message
 */
export function showError(message) {
  const banner = $('error-banner');
  if (!message) {
    banner.classList.add('hidden');
    banner.textContent = '';
    return;
  }
  banner.textContent = message;
  banner.classList.remove('hidden');
}

/**
 * @param {import('./pdfAnalyzer.js').AnalysisResult} result
 */
export function renderStats(result) {
  const grid = $('stats-grid');
  grid.replaceChildren();

  STAT_CARDS.forEach((card, index) => {
    const value = result[card.key];
    const el = document.createElement('article');
    el.className = 'stat-card';
    el.style.animationDelay = `${index * 60}ms`;
    el.innerHTML = `
      <div class="stat-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">${ICONS[card.icon]}</svg>
      </div>
      <p class="stat-label">${card.label}</p>
      <p class="stat-value">${card.format(value)}</p>
    `;
    grid.appendChild(el);
  });

  $('results-section').classList.remove('hidden');
}

/**
 * @param {{ page: number, words: number }[]} wordsPerPage
 */
export function renderWordsPerPageChart(wordsPerPage) {
  const container = $('per-page-chart');
  container.replaceChildren();

  if (!wordsPerPage.length) {
    container.textContent = 'No pages to display.';
    return;
  }

  const maxWords = Math.max(...wordsPerPage.map((p) => p.words), 1);

  for (const entry of wordsPerPage) {
    const row = document.createElement('div');
    row.className = 'bar-row';
    const pct = Math.round((entry.words / maxWords) * 100);

    const label = document.createElement('span');
    label.className = 'bar-label';
    label.textContent = `p.${entry.page}`;

    const trackEl = document.createElement('div');
    trackEl.className = 'bar-track';
    trackEl.setAttribute('role', 'presentation');

    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = `${pct}%`;
    trackEl.appendChild(fill);

    const count = document.createElement('span');
    count.className = 'bar-count';
    count.textContent = String(entry.words);

    row.append(label, trackEl, count);
    container.appendChild(row);
  }
}

/**
 * @param {'idle' | 'loading' | 'done' | 'error'} state
 * @param {string} [content]
 */
export function renderSummary(state, content = '') {
  const box = $('summary-box');
  box.className = 'summary-box';

  if (state === 'loading') {
    box.classList.add('is-loading');
    box.innerHTML = '<p class="summary-loading">Generating summary…</p>';
    return;
  }

  if (state === 'error') {
    box.classList.add('is-error');
    box.innerHTML = `<p class="summary-error">${escapeSummaryHtml(content)}</p>`;
    return;
  }

  if (state === 'done') {
    const paragraphs = content.split(/\n\n+/).filter(Boolean);
    box.replaceChildren();
    for (const para of paragraphs) {
      const p = document.createElement('p');
      p.textContent = para.replace(/\n/g, ' ').trim();
      box.appendChild(p);
    }
    return;
  }

  box.innerHTML = '<p class="summary-placeholder">Summary will appear here after analysis.</p>';
}

/**
 * @param {string} value
 * @returns {string}
 */
function escapeSummaryHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Reset UI to initial upload state (keeps theme).
 */
export function resetUploadUi() {
  showError(null);
  setProgressVisible(false);
  updateProgress(0, 'Preparing…');
  $('file-meta').classList.add('hidden');
  $('file-meta').replaceChildren();
  $('results-section').classList.add('hidden');
  $('stats-grid').replaceChildren();
  $('per-page-chart').replaceChildren();
  renderSummary('idle');
  $('file-input').value = '';
  $('drop-zone').classList.remove('is-dragover', 'is-busy');
}
