/**
 * Configures and loads PDF documents via pdf.js.
 */
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/** Recommended max file size (bytes) before showing a warning. */
export const LARGE_FILE_THRESHOLD = 100 * 1024 * 1024;

/** Hard reject above this size to protect browser memory. */
export const MAX_FILE_SIZE = 250 * 1024 * 1024;

/**
 * @param {File} file
 * @returns {Promise<import('pdfjs-dist').PDFDocumentProxy>}
 */
export async function loadPdfDocument(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
    disableAutoFetch: false,
    stopAtErrors: false,
  });

  return loadingTask.promise;
}

export { pdfjsLib };
