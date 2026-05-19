/**
 * Detects and counts embedded images in a PDF using pdf.js operator lists.
 *
 * Technical approach:
 * PDF pages are rendered as streams of drawing operators. When an image XObject
 * is painted, pdf.js emits ops like paintImageXObject or paintInlineImageXObject.
 * We scan each page's operator list, collect unique image object names per page,
 * then deduplicate across the document (the same XObject ref may appear on
 * multiple pages but counts as one embedded image).
 */
import { OPS } from 'pdfjs-dist';

/** Operator codes that paint raster or inline images onto the page. */
const IMAGE_PAINT_OPS = new Set([
  OPS.paintImageXObject,
  OPS.paintInlineImageXObject,
  OPS.paintImageMaskXObject,
  OPS.paintImageMaskXObjectGroup,
]);

/**
 * Count unique image paints on a single page via its operator list.
 * @param {import('pdfjs-dist').PDFPageProxy} page
 * @returns {Promise<string[]>} Unique image object keys referenced on this page
 */
async function getImageKeysOnPage(page) {
  const operatorList = await page.getOperatorList();
  const { fnArray, argsArray } = operatorList;
  const keys = new Set();

  for (let i = 0; i < fnArray.length; i++) {
    if (!IMAGE_PAINT_OPS.has(fnArray[i])) continue;

    const args = argsArray[i];
    if (!args?.length) continue;

    // First arg is typically the image name / ref string for XObject paints.
    const key = typeof args[0] === 'string' ? args[0] : String(args[0]);
    keys.add(key);
  }

  return [...keys];
}

/**
 * Count all embedded images referenced across the document.
 * @param {import('pdfjs-dist').PDFDocumentProxy} pdf
 * @param {(pageNum: number, total: number) => void} [onProgress]
 * @returns {Promise<{ imageCount: number, imagesPerPage: { page: number, count: number }[] }>}
 */
export async function countEmbeddedImages(pdf, onProgress) {
  const pageCount = pdf.numPages;
  const globalSeen = new Set();
  const imagesPerPage = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    onProgress?.(pageNum, pageCount);
    const page = await pdf.getPage(pageNum);
    const pageKeys = await getImageKeysOnPage(page);

    imagesPerPage.push({ page: pageNum, count: pageKeys.length });

    for (const key of pageKeys) {
      // pdf.js image names are scoped per page stream; prefix avoids collisions.
      globalSeen.add(`${pageNum}::${key}`);
    }

    if (pageNum % 5 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return {
    imageCount: globalSeen.size,
    imagesPerPage,
  };
}
