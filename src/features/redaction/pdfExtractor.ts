import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let workerInitialized = false;

function ensurePdfWorker(): void {
  if (!workerInitialized) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    workerInitialized = true;
  }
}

export interface LocalPdfExtraction {
  fileName: string;
  pageCount: number;
  characterCount: number;
  extractedText: string;
  processedLocally: true;
}

/**
 * Extracts text from a PDF strictly inside the local browser using PDF.js.
 * Raw PDF bytes never leave the client device.
 */
export async function extractPdfTextLocally(file: File): Promise<LocalPdfExtraction> {
  ensurePdfWorker();
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if ('str' in item) {
        currentLine += item.str;
        if (item.hasEOL) {
          lines.push(currentLine.trim());
          currentLine = '';
        } else {
          currentLine += ' ';
        }
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    pageTexts.push(`--- Page ${pageNum} ---\n${lines.join('\n')}`);
  }

  const extractedText = pageTexts.join('\n\n').trim();

  return {
    fileName: file.name,
    pageCount: pdf.numPages,
    characterCount: extractedText.length,
    extractedText,
    processedLocally: true,
  };
}

export interface LocalImageInspection {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  detectedText: string;
  ocrMethod: 'chrome_text_detector' | 'manual_transcript_required';
}

/**
 * Inspects an uploaded image locally without uploading raw pixels to the cloud.
 * Uses Chrome's native TextDetector API when enabled; otherwise surfaces dimensions and prompts local verification.
 */
export async function inspectImageLocally(file: File): Promise<LocalImageInspection> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode local image file.'));
      el.src = objectUrl;
    });

    let detectedText = '';
    let ocrMethod: LocalImageInspection['ocrMethod'] = 'manual_transcript_required';

    const winWithOcr = window as unknown as {
      TextDetector?: new () => {
        detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
      };
    };

    if (typeof winWithOcr.TextDetector === 'function') {
      try {
        const detector = new winWithOcr.TextDetector();
        const bitmap = await createImageBitmap(file);
        const blocks = await detector.detect(bitmap);
        bitmap.close();
        const extracted = blocks
          .map((b) => b.rawValue?.trim())
          .filter(Boolean)
          .join('\n');
        if (extracted) {
          detectedText = extracted;
          ocrMethod = 'chrome_text_detector';
        }
      } catch {
        // Native experimental TextDetector unavailable or failed cleanly
      }
    }

    return {
      fileName: file.name,
      mimeType: file.type || 'image/*',
      sizeBytes: file.size,
      width: img.naturalWidth,
      height: img.naturalHeight,
      detectedText,
      ocrMethod,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
