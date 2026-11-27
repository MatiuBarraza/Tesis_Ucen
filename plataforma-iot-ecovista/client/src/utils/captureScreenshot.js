import { domToPng } from 'modern-screenshot';

const CAPTURE_FILTER_TAGS = new Set(['IFRAME', 'VIDEO', 'CANVAS']);

function shouldIncludeNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return true;

  const el = /** @type {HTMLElement} */ (node);
  if (CAPTURE_FILTER_TAGS.has(el.tagName)) return false;
  if (el.classList?.contains('chatbot-toggle') || el.classList?.contains('chatbot-window')) return false;
  if (el.closest?.('.chatbot-window, .chatbot-toggle')) return false;

  return true;
}

function buildCaptureOptions({ backgroundColor, scale }) {
  return {
    backgroundColor,
    scale: scale ?? Math.min(window.devicePixelRatio || 1, 2),
    timeout: 60_000,
    maximumCanvasSize: 8192,
    filter: shouldIncludeNode,
    features: {
      restoreScrollPosition: true,
    },
    fetch: {
      requestInit: {
        credentials: 'include',
        cache: 'force-cache',
      },
    },
    onCloneNode: (cloned) => {
      if (cloned.nodeType !== Node.ELEMENT_NODE) return;
      const el = /** @type {HTMLElement} */ (cloned);
      el.style.backdropFilter = 'none';
      el.style.webkitBackdropFilter = 'none';
    },
  };
}

/**
 * Captura un nodo DOM como PNG usando el render nativo del navegador (compatible con color-mix y CSS moderno).
 */
export async function captureElementAsPng(element, { backgroundColor = '#f8fafc', scale } = {}) {
  if (!element) {
    throw new Error('Elemento no encontrado');
  }

  const primaryScale = scale ?? Math.min(window.devicePixelRatio || 1, 2);

  try {
    return await domToPng(element, buildCaptureOptions({ backgroundColor, scale: primaryScale }));
  } catch (primaryError) {
    if (primaryScale <= 1) throw primaryError;
    return domToPng(element, buildCaptureOptions({ backgroundColor, scale: 1 }));
  }
}

export function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
