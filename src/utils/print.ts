import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface InstantPrintOptions {
  title?: string;
  pageSize?: 'a4-full' | 'a4-half' | 'thermal' | 'auto';
  withGoldBorder?: boolean;
}

const TOAST_ID = 'siddhi-pdf-toast';

function showPdfToast(message: string, variant: 'loading' | 'success' | 'error' = 'loading') {
  if (typeof document === 'undefined') return;
  let toast = document.getElementById(TOAST_ID);
  if (!toast) {
    toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.className = 'no-print';
    toast.style.cssText = [
      'position:fixed',
      'bottom:22px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:99999',
      'padding:10px 18px',
      'border-radius:12px',
      'font-size:12px',
      'font-weight:700',
      'font-family:system-ui,-apple-system,sans-serif',
      'box-shadow:0 12px 30px rgba(0,0,0,0.45)',
      'display:flex',
      'align-items:center',
      'gap:8px',
      'max-width:92vw',
      'text-align:center',
      'transition:opacity 0.2s ease'
    ].join(';');
    document.body.appendChild(toast);
  }

  if (variant === 'loading') {
    toast.style.background = '#1e293b';
    toast.style.color = '#fbbf24';
    toast.style.border = '1px solid #d97706';
  } else if (variant === 'success') {
    toast.style.background = '#064e3b';
    toast.style.color = '#a7f3d0';
    toast.style.border = '1px solid #10b981';
  } else {
    toast.style.background = '#7f1d1d';
    toast.style.color = '#fecaca';
    toast.style.border = '1px solid #ef4444';
  }

  toast.textContent = message;
  toast.style.opacity = '1';

  if (variant !== 'loading') {
    window.setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.style.opacity = '0';
        window.setTimeout(() => {
          toast?.parentNode?.removeChild(toast);
        }, 250);
      }
    }, 3000);
  }
}

function sanitizeFileName(name?: string): string {
  const cleaned = (name || 'Siddhi_Finance_Document')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.endsWith('.pdf') ? cleaned : `${cleaned || 'Document'}.pdf`;
}

async function inlineImageToDataUrl(imgEl: HTMLImageElement, maxDim = 600): Promise<string | null> {
  const src = imgEl.getAttribute('src') || imgEl.src;
  if (!src) return null;
  if (src.startsWith('data:')) return src;

  const drawSource = (source: HTMLImageElement): string | null => {
    try {
      const natW = source.naturalWidth || 200;
      const natH = source.naturalHeight || 200;
      const scale = Math.min(1, maxDim / Math.max(natW, natH));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(natW * scale));
      canvas.height = Math.max(1, Math.round(natH * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  };

  if (imgEl.complete && imgEl.naturalWidth > 0) {
    const direct = drawSource(imgEl);
    if (direct) return direct;
  }

  // Try fetching as blob (works for same-origin and CORS-enabled QR images)
  try {
    const resp = await fetch(src, { mode: 'cors' });
    if (resp.ok) {
      const blob = await resp.blob();
      const dataUrl = await new Promise<string | null>((res) => {
        const reader = new FileReader();
        reader.onloadend = () => res(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => res(null);
        reader.readAsDataURL(blob);
      });
      if (dataUrl) return dataUrl;
    }
  } catch {
    // Ignore CORS fetch errors and fall through
  }

  return new Promise((resolve) => {
    const loader = new Image();
    loader.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2500);
    loader.onload = () => {
      window.clearTimeout(timer);
      resolve(drawSource(loader));
    };
    loader.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    loader.src = src;
  });
}

async function prepareCloneImages(originalEl: HTMLElement, cloneEl: HTMLElement): Promise<void> {
  const origImgs = Array.from(originalEl.querySelectorAll('img'));
  const cloneImgs = Array.from(cloneEl.querySelectorAll('img'));

  await Promise.all(
    cloneImgs.map(async (cloneImg, idx) => {
      const origImg = origImgs[idx];
      const targetImg = origImg || cloneImg;
      const dataUrl = await inlineImageToDataUrl(targetImg, 640);
      if (dataUrl) {
        cloneImg.removeAttribute('srcset');
        cloneImg.removeAttribute('crossorigin');
        cloneImg.setAttribute('src', dataUrl);
        cloneImg.style.visibility = 'visible';
      } else {
        // Prevent html-to-image from throwing "Image could not be loaded"
        cloneImg.style.display = 'none';
      }
    })
  );
}

/**
 * Generates and downloads a crisp PDF directly from any printable DOM node.
 * Replaces unreliable window.print() (often blocked in mobile Chrome & iframes)
 * with guaranteed one-click PDF download across every tab.
 */
export async function triggerInstantPrint(
  target: HTMLElement | string | null | undefined,
  options: InstantPrintOptions = {}
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  let sourceEl: HTMLElement | null = null;
  if (typeof target === 'string') {
    sourceEl = document.querySelector<HTMLElement>(target);
  } else if (target instanceof HTMLElement) {
    sourceEl = target;
  }

  if (!sourceEl) {
    sourceEl = document.querySelector<HTMLElement>('.print-page');
  }

  if (!sourceEl) {
    showPdfToast('Print content not found on this screen.', 'error');
    return false;
  }

  const fileName = sanitizeFileName(options.title);
  showPdfToast('PDF तैयार हो रही है... / Preparing PDF...', 'loading');

  const isThermal = options.pageSize === 'thermal';
  const isHalf = options.pageSize === 'a4-half';
  const contentWidthPx = isThermal ? 320 : 794;
  const framePadPx = isThermal ? 8 : 10;

  const host = document.createElement('div');
  host.style.cssText = [
    'position:fixed',
    'left:-12000px',
    'top:0',
    `width:${contentWidthPx + framePadPx * 2}px`,
    'background:#ffffff',
    'z-index:-1',
    'pointer-events:none',
    'overflow:visible'
  ].join(';');

  try {
    const captureFrame = document.createElement('div');
    captureFrame.style.cssText = [
      `width:${contentWidthPx + framePadPx * 2}px`,
      `padding:${framePadPx}px`,
      'box-sizing:border-box',
      'background:#ffffff',
      'color:#0f172a',
      'overflow:visible'
    ].join(';');

    const clone = sourceEl.cloneNode(true) as HTMLElement;
    clone.classList.remove(
      'hidden',
      'print:block',
      'overflow-y-auto',
      'overflow-x-auto',
      'overflow-hidden',
      'max-h-[90vh]',
      'shadow-2xl',
      'shadow-xl',
      'shadow-lg',
      'rounded-3xl',
      'rounded-2xl',
      'rounded-xl'
    );

    if (sourceEl.classList.contains('print-modal-light')) {
      clone.classList.add('pdf-capture-light');
    }

    // Remove interactive-only elements inside clone
    clone.querySelectorAll('.no-print').forEach((el) => el.remove());

    // Expand all nested scroll containers
    clone.querySelectorAll<HTMLElement>('.overflow-y-auto, .overflow-x-auto, .overflow-hidden').forEach((el) => {
      el.style.overflow = 'visible';
      el.style.maxHeight = 'none';
      el.style.height = 'auto';
    });

    // Configure white-paper framing
    clone.style.display = isHalf ? 'block' : 'flex';
    clone.style.flexDirection = 'column';
    clone.style.justifyContent = 'space-between';
    clone.style.boxSizing = 'border-box';
    clone.style.width = `${contentWidthPx}px`;
    clone.style.maxWidth = `${contentWidthPx}px`;
    clone.style.height = 'auto';
    clone.style.maxHeight = 'none';
    clone.style.margin = '0';
    clone.style.background = '#ffffff';
    clone.style.color = '#0f172a';
    clone.style.borderRadius = '0';
    clone.style.boxShadow = 'none';
    clone.style.overflow = 'visible';

    if (options.withGoldBorder === false) {
      clone.style.border = isThermal ? '1px dashed #64748b' : '1px solid #cbd5e1';
    } else {
      clone.style.border = isThermal ? '1px dashed #64748b' : '6px double #d97706';
    }

    if (isThermal) {
      clone.style.padding = '14px';
    } else if (isHalf) {
      clone.style.minHeight = '480px';
      clone.style.padding = '22px 26px';
    } else if (options.pageSize === 'a4-full') {
      clone.style.minHeight = '1060px';
      clone.style.padding = '26px 28px';
    } else {
      clone.style.padding = '22px';
    }

    // Inline all images before mounting & rendering
    await prepareCloneImages(sourceEl, clone);

    captureFrame.appendChild(clone);
    host.appendChild(captureFrame);
    document.body.appendChild(host);

    // Wait two frames for layout metrics to settle
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    const frameRect = captureFrame.getBoundingClientRect();
    const measuredW = Math.ceil(Math.max(captureFrame.offsetWidth, frameRect.width, contentWidthPx + framePadPx * 2));
    const measuredH = Math.ceil(Math.max(captureFrame.offsetHeight, frameRect.height, clone.offsetHeight + framePadPx * 2));

    const dataUrl = await toPng(captureFrame, {
      cacheBust: false,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
      width: measuredW,
      height: measuredH,
      skipAutoScale: true,
      style: {
        margin: '0',
        padding: `${framePadPx}px`,
        boxSizing: 'border-box',
        background: '#ffffff'
      }
    });

    if (isThermal) {
      const pdfWidthMm = 80;
      const pdfHeightMm = Math.max(90, Math.round((measuredH * pdfWidthMm) / measuredW));
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidthMm, pdfHeightMm]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
      pdf.save(fileName);
    } else {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const pageW = pdf.internal.pageSize.getWidth(); // 210mm
      const pageH = pdf.internal.pageSize.getHeight(); // 297mm
      const margin = 4;
      const maxW = pageW - margin * 2;
      const maxH = isHalf ? 142 : pageH - margin * 2;

      let renderW = maxW;
      let renderH = (measuredH * renderW) / measuredW;
      if (renderH > maxH) {
        renderH = maxH;
        renderW = (measuredW * renderH) / measuredH;
      }

      const x = (pageW - renderW) / 2;
      const y = margin;
      pdf.addImage(dataUrl, 'PNG', x, y, renderW, renderH, undefined, 'FAST');
      pdf.save(fileName);
    }

    showPdfToast(`PDF डाउनलोड हो गई: ${fileName}`, 'success');
    return true;
  } catch (err) {
    console.error('PDF generation failed:', err);
    showPdfToast('PDF बनाने में दिक्कत आई, कृपया पुनः प्रयास करें।', 'error');
    return false;
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
