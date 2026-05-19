# PDF Analyzer

A modern, fully client-side PDF analysis tool. Upload a PDF in the browser to extract text statistics, count embedded images, preview pages, and export results as JSON — no server required.

## Features

- Drag-and-drop and file-picker upload (PDF only)
- Word, character, page, and embedded image counts
- Words-per-page bar chart
- Dark / light theme
- Progress indicator and error handling
- Large-file warnings (100 MB+) with a 250 MB hard limit

## Project structure

```
pdf-analyzer/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.js                 # App entry & event wiring
    ├── styles/
    │   └── main.css
    └── modules/
        ├── pdfLoader.js        # pdf.js worker setup & document load
        ├── textExtractor.js    # Text extraction & word/char stats
        ├── imageCounter.js     # Embedded image detection
        ├── pdfAnalyzer.js      # Analysis orchestration
        ├── theme.js            # Dark mode
        └── ui.js               # DOM rendering helpers
```

## Installation

Requires **Node.js 18+**.

```bash
cd pdf-analyzer
npm install
```

## Run (development)

```bash
npm run dev
```

Opens [http://localhost:5173](http://localhost:5173) with hot reload.

## Build for production

```bash
npm run build
npm run preview
```

Static output is written to `dist/` and can be hosted on any static file server.

## Dependencies

| Package       | Purpose                          |
|---------------|----------------------------------|
| `pdfjs-dist`  | PDF parsing, text, operators     |
| `vite`        | Dev server and production bundle |

## How image counting works

PDFs store pages as **content streams** — sequences of drawing operators (move text, draw lines, paint images). Raster images are stored as **Image XObjects** in the page’s resource dictionary.

**pdf.js** parses each page into an **operator list** (`page.getOperatorList()`): parallel arrays of operation codes (`fnArray`) and arguments (`argsArray`). When the PDF renderer would paint an image, pdf.js emits operators such as:

- `paintImageXObject` — external image XObject
- `paintInlineImageXObject` — inline image data
- `paintImageMaskXObject` — image mask

The `imageCounter` module scans each page’s operator list for these codes, reads the image reference name from the first argument, and collects **unique names per page**. Names are deduplicated document-wide as `pageNum:imageKey` because pdf.js often reuses short identifiers per page stream.

This counts images that are **referenced for rendering** on each page, which aligns with embedded XObjects used in the document. Images defined in resources but never painted may not appear in the operator list.

## License

MIT
