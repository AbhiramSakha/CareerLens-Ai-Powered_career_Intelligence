export function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const lib = (window as any).pdfjsLib;
    if (!lib) {
      reject(new Error('PDF reader failed to load. Please refresh the page and try again.'));
      return;
    }
    lib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    lib.getDocument(
      new Uint8Array(buffer),
      {},
      (url: string) => reject(new Error(`Could not read the PDF (worker: ${url})`))
    ).promise.then(async (pdf: any) => {
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map((item: any) => item.str).join(' ') + '\n';
      }
      if (text.trim().length === 0) {
        reject(new Error('No readable text found in this PDF. It may be a scanned image, which is not supported yet.'));
        return;
      }
      resolve(text.trim());
    }).catch((e: unknown) => reject(e instanceof Error ? e : new Error('Could not read the PDF')));
  });
}

export function validatePdfFile(file: File): string {
  if (file.type !== 'application/pdf') return 'Only PDF files are supported.';
  if (file.size > 5 * 1024 * 1024) return 'File must be smaller than 5 MB.';
  return '';
}
