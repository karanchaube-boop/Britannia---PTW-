/**
 * Full, uncropped vector Britannia logo encoded as a self-contained SVG data URL
 * and rasterized to a high-DPI Base64 PNG for reliable jsPDF embedding (zero CORS,
 * zero cropping, crisp red/yellow/green colors on white background).
 */

export const BRITANNIA_LOGO_VIEWBOX_W = 640;
export const BRITANNIA_LOGO_VIEWBOX_H = 220;

export const BRITANNIA_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BRITANNIA_LOGO_VIEWBOX_W} ${BRITANNIA_LOGO_VIEWBOX_H}" width="${BRITANNIA_LOGO_VIEWBOX_W}" height="${BRITANNIA_LOGO_VIEWBOX_H}" preserveAspectRatio="xMidYMid meet">
  <rect width="640" height="220" fill="#FFFFFF"/>
  <!-- Outer yellow lower-left ribbon swoosh -->
  <path d="M 18 140 Q 220 148 395 190 Q 435 198 468 176 L 452 140 L 18 128 Z" fill="#FFD600"/>
  <!-- Green lower-right curved swoosh rising from dip -->
  <path d="M 358 174 Q 422 212 465 186 Q 535 148 622 144 L 622 122 Q 495 126 358 174 Z" fill="#6FB43F"/>
  <!-- Primary arched red banner -->
  <path d="M 18 44 Q 320 -4 622 44 L 622 134 Q 495 122 396 152 Q 210 132 18 138 Z" fill="#EC1C24"/>
  <!-- Subtle separation accent between red and yellow/green curves -->
  <path d="M 18 138 Q 210 132 396 152 Q 495 122 622 134 L 622 142 Q 495 130 398 160 Q 210 140 18 144 Z" fill="#FFD600" opacity="0.22"/>
  <!-- Full uncropped BRITANNIA wordmark -->
  <text
    x="320"
    y="108"
    text-anchor="middle"
    fill="#FFFFFF"
    font-family="Arial, Helvetica, 'Liberation Sans', sans-serif"
    font-weight="900"
    font-size="82"
    letter-spacing="4"
  >BRITANNIA</text>
</svg>`;

export const BRITANNIA_LOGO_SVG_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  BRITANNIA_LOGO_SVG,
)}`;

let cachedPngPromise: Promise<{ dataUrl: string; width: number; height: number }> | null = null;

/**
 * Loads the SVG data URL into an HTMLImageElement, waits until fully loaded
 * (img.complete / onload), renders it to a crisp 2x canvas, and returns a
 * Base64 PNG data URL with exact natural aspect ratio dimensions for jsPDF.
 */
export function getBritanniaLogoPngDataUrl(): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  if (cachedPngPromise) return cachedPngPromise;

  cachedPngPromise = new Promise((resolve, reject) => {
    const scale = 2;
    const width = BRITANNIA_LOGO_VIEWBOX_W * scale;
    const height = BRITANNIA_LOGO_VIEWBOX_H * scale;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const drawToCanvas = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize canvas for logo rendering.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width,
          height,
        });
      } catch (err) {
        cachedPngPromise = null;
        reject(err);
      }
    };

    img.onload = drawToCanvas;
    img.onerror = () => {
      cachedPngPromise = null;
      reject(new Error('Failed to load Britannia logo image for PDF.'));
    };
    img.src = BRITANNIA_LOGO_SVG_DATA_URL;

    if (img.complete && img.naturalWidth > 0) {
      drawToCanvas();
    }
  });

  return cachedPngPromise;
}
