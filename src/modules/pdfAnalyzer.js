/**
 * Orchestrates full PDF analysis: text stats, image counts, and metadata.
 */
import { loadPdfDocument, LARGE_FILE_THRESHOLD, MAX_FILE_SIZE } from './pdfLoader.js';
import { extractDocumentText } from './textExtractor.js';
import { countEmbeddedImages } from './imageCounter.js';

/**
 * @typedef {Object} AnalysisResult
 * @property {string} fileName
 * @property {number} fileSize
 * @property {string} fileSizeFormatted
 * @property {number} totalWords
 * @property {number} totalCharacters
 * @property {number} pageCount
 * @property {number} imageCount
 * @property {{ page: number, words: number, characters: number }[]} wordsPerPage
 * @property {{ page: number, count: number }[]} imagesPerPage
 * @property {string} analyzedAt
 * @property {boolean} largeFileWarning
 * @property {string} fullText
 */

/**
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validate that the file is an acceptable PDF upload.
 * @param {File} file
 * @returns {{ valid: boolean, error?: string, warning?: string }}
 */
export function validatePdfFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const isPdfMime = file.type === 'application/pdf';
  const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');

  if (!isPdfMime && !hasPdfExtension) {
    return { valid: false, error: 'Only PDF files are allowed. Please upload a .pdf file.' };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File is too large (${formatFileSize(file.size)}). Maximum size is ${formatFileSize(MAX_FILE_SIZE)}.`,
    };
  }

  let warning;
  if (file.size > LARGE_FILE_THRESHOLD) {
    warning = `Large file (${formatFileSize(file.size)}). Analysis may take longer.`;
  }

  return { valid: true, warning };
}

/**
 * Run complete analysis on a PDF file.
 * @param {File} file
 * @param {{ onProgress?: (percent: number, detail: string) => void }} [options]
 * @returns {Promise<{ result: AnalysisResult, pdf: import('pdfjs-dist').PDFDocumentProxy }>}
 */
export async function analyzePdf(file, options = {}) {
  const { onProgress } = options;
  const validation = validatePdfFile(file);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const report = (percent, detail) => onProgress?.(percent, detail);

  report(5, 'Loading PDF…');
  const pdf = await loadPdfDocument(file);
  const pageCount = pdf.numPages;

  report(10, `Processing ${pageCount} page(s)…`);

  // Text extraction: ~10%–55%
  const textStats = await extractDocumentText(pdf, (page, total) => {
    const pct = 10 + Math.round((page / total) * 45);
    report(pct, `Extracting text — page ${page} of ${total}`);
  });

  // Image counting: ~55%–90%
  const imageStats = await countEmbeddedImages(pdf, (page, total) => {
    const pct = 55 + Math.round((page / total) * 35);
    report(pct, `Detecting images — page ${page} of ${total}`);
  });

  report(95, 'Finalizing results…');

  const result = {
    fileName: file.name,
    fileSize: file.size,
    fileSizeFormatted: formatFileSize(file.size),
    totalWords: textStats.totalWords,
    totalCharacters: textStats.totalCharacters,
    pageCount: textStats.pageCount,
    imageCount: imageStats.imageCount,
    wordsPerPage: textStats.wordsPerPage,
    imagesPerPage: imageStats.imagesPerPage,
    analyzedAt: new Date().toISOString(),
    largeFileWarning: Boolean(validation.warning),
    fullText: textStats.fullText,
  };

  report(100, 'Complete');
  return { result, pdf };
}
