import { CustomFontOption } from '@/types/video';

const loadedFontKeys = new Set<string>();

export async function registerCustomFontInBrowser(font: CustomFontOption): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const key = `${font.source}:${font.family}`;
  if (loadedFontKeys.has(key)) return;
  loadedFontKeys.add(key);

  try {
    if (font.source === 'google') {
      const existing = document.querySelector(`link[data-vtps-font="${CSS.escape(font.family)}"]`);
      if (!existing) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.setAttribute('data-vtps-font', font.family);
        const encoded = encodeURIComponent(font.family).replace(/%20/g, '+');
        link.href = `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,700;1,400;1,700&display=swap`;
        document.head.appendChild(link);
      }
      if ('fonts' in document) {
        await Promise.allSettled([
          document.fonts.load(`400 48px "${font.family}"`),
          document.fonts.load(`700 48px "${font.family}"`),
        ]);
      }
    } else if (font.source === 'file' && font.dataUrl && 'FontFace' in window) {
      const face = new FontFace(font.family, `url(${font.dataUrl})`);
      const loadedFace = await face.load();
      document.fonts.add(loadedFace);
    }
  } catch (err) {
    console.warn(`Não foi possível carregar a fonte "${font.family}":`, err);
  }
}
