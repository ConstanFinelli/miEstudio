import * as pdfjsLib from 'pdfjs-dist';

if (typeof window !== 'undefined') {
  // Use local Vite-bundled worker, with CDN fallback if worker bundle fails
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
  }
}

export { pdfjsLib };

