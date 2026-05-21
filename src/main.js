/**
 * Application entry — wires upload handlers and analysis.
 */
import { analyzePdf, validatePdfFile } from './modules/pdfAnalyzer.js';
import { summarizePdfText } from './modules/summarizer.js';
import { initTheme } from './modules/theme.js';
import {
  $,
  showFileMeta,
  setProgressVisible,
  updateProgress,
  showError,
  renderStats,
  renderWordsPerPageChart,
  renderSummary,
  resetUploadUi,
} from './modules/ui.js';

let isAnalyzing = false;

const dropZone = $('drop-zone');
const fileInput = $('file-input');
const browseBtn = $('browse-btn');

initTheme($('theme-toggle'));

browseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  fileInput.click();
});

dropZone.addEventListener('click', () => {
  if (!isAnalyzing) fileInput.click();
});

dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (!isAnalyzing) fileInput.click();
  }
});

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) void handleFile(file);
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('is-dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('is-dragover');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('is-dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) void handleFile(file);
});

$('upload-another-btn').addEventListener('click', () => {
  resetUploadUi();
});

/**
 * @param {File} file
 */
async function handleFile(file) {
  const validation = validatePdfFile(file);
  if (!validation.valid) {
    showError(validation.error ?? 'Invalid file.');
    return;
  }

  isAnalyzing = true;
  dropZone.classList.add('is-busy');
  showError(null);
  $('results-section').classList.add('hidden');
  setProgressVisible(true);
  updateProgress(0, 'Starting analysis…');

  try {
    const { result } = await analyzePdf(file, {
      onProgress: (percent, detail) => updateProgress(percent, detail),
    });

    showFileMeta(result);
    renderStats(result);
    renderWordsPerPageChart(result.wordsPerPage);

    renderSummary('loading');
    updateProgress(92, 'Generating AI summary…');
    try {
      const summary = await summarizePdfText(result.fullText, result.fileName);
      renderSummary('done', summary);
    } catch (summaryErr) {
      const msg =
        summaryErr instanceof Error ? summaryErr.message : 'Could not generate summary.';
      renderSummary('error', msg);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Analysis failed. Please try another PDF.';
    showError(message);
  } finally {
    isAnalyzing = false;
    dropZone.classList.remove('is-busy');
    setProgressVisible(false);
  }
}
