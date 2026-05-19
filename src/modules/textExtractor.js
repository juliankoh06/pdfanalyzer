/**
 * Extracts readable text and computes word/character statistics per page.
 */

/**
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * @param {string} text
 * @returns {number}
 */
export function countCharacters(text) {
  return text.replace(/\s/g, '').length;
}

/**
 * Extract text from a single PDF page.
 * @param {import('pdfjs-dist').PDFPageProxy} page
 * @returns {Promise<string>}
 */
export async function extractPageText(page) {
  const textContent = await page.getTextContent();
  const strings = textContent.items
    .map((item) => ('str' in item ? item.str : ''))
    .filter(Boolean);

  return strings.join(' ');
}

/**
 * Walk all pages and build text statistics.
 * @param {import('pdfjs-dist').PDFDocumentProxy} pdf
 * @param {(pageNum: number, total: number) => void} [onProgress]
 * @returns {Promise<{
 *   fullText: string,
 *   totalWords: number,
 *   totalCharacters: number,
 *   pageCount: number,
 *   wordsPerPage: { page: number, words: number, characters: number }[]
 * }>}
 */
export async function extractDocumentText(pdf, onProgress) {
  const pageCount = pdf.numPages;
  const pageTexts = [];
  const wordsPerPage = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    onProgress?.(pageNum, pageCount);
    const page = await pdf.getPage(pageNum);
    const text = await extractPageText(page);
    pageTexts.push(text);

    const words = countWords(text);
    wordsPerPage.push({
      page: pageNum,
      words,
      characters: countCharacters(text),
    });

    // Yield to the main thread between pages for large documents.
    if (pageNum % 5 === 0) {
      await yieldToMain();
    }
  }

  const fullText = pageTexts.join('\n\n');
  return {
    fullText,
    totalWords: countWords(fullText),
    totalCharacters: countCharacters(fullText),
    pageCount,
    wordsPerPage,
  };
}

function yieldToMain() {
  return new Promise((resolve) => {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => resolve(), { timeout: 50 });
    } else {
      setTimeout(resolve, 0);
    }
  });
}
