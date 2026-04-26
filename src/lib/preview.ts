// Resuelve URL/tag a recurso renderizable.
// Tipos:
//  - tag: [IMG:archivo.jpg] -> /api/evidencia/archivo.jpg
//  - URL https directa imagen/pdf -> embed
//  - Google Photos / Drive -> link externo (no embeddable)

export type Preview = {
  kind: 'image' | 'pdf' | 'external' | 'none';
  src: string | null;
  href: string | null;
  label: string;
};

export function resolvePreview(raw: string | null): Preview {
  if (!raw) return { kind: 'none', src: null, href: null, label: '' };
  const v = raw.trim();
  if (!v) return { kind: 'none', src: null, href: null, label: '' };

  const tag = v.match(/^\[IMG:(.+)\]$/);
  if (tag) {
    const name = tag[1];
    const ext = name.split('.').pop()?.toLowerCase();
    const src = `/api/evidencia/${encodeURIComponent(name)}`;
    if (ext === 'pdf') return { kind: 'pdf', src, href: src, label: name };
    return { kind: 'image', src, href: src, label: name };
  }

  if (v.startsWith('evidencias/')) {
    const name = v.replace(/^evidencias\//, '');
    const ext = name.split('.').pop()?.toLowerCase();
    const src = `/api/evidencia/${encodeURIComponent(name)}`;
    if (ext === 'pdf') return { kind: 'pdf', src, href: src, label: name };
    return { kind: 'image', src, href: src, label: name };
  }

  // URL directa
  if (/^https?:\/\//.test(v)) {
    if (/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(v)) return { kind: 'image', src: v, href: v, label: 'imagen' };
    if (/\.pdf(\?|$)/i.test(v)) return { kind: 'pdf', src: v, href: v, label: 'pdf' };
    let label = 'link';
    if (/photos\.app\.goo\.gl|photos\.google/i.test(v)) label = 'Google Photos';
    else if (/drive\.google/i.test(v)) label = 'Google Drive';
    else if (/onedrive|1drv/i.test(v)) label = 'OneDrive';
    return { kind: 'external', src: null, href: v, label };
  }

  return { kind: 'external', src: null, href: v, label: 'link' };
}
