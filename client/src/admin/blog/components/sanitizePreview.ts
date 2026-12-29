import { resolveMediaUrl } from '../../../shared/api/http';

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'H2',
  'H3',
  'H4',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'A',
  'IMG',
  'CODE',
  'PRE',
  'HR',
  'DIV',
  'SPAN',
]);

const DROP_ENTIRE_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'SVG',
  'MATH',
  'FORM',
  'INPUT',
  'BUTTON',
  'TEXTAREA',
  'SELECT',
]);

function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function cleanNode(node: Node): void {
  const children = Array.from(node.childNodes);
  for (const child of children) {
    if (child.nodeType === Node.COMMENT_NODE) {
      node.removeChild(child);
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const el = child as Element;
    const tag = el.tagName.toUpperCase();

    if (DROP_ENTIRE_TAGS.has(tag)) {
      node.removeChild(el);
      continue;
    }

    cleanNode(el);

    if (!ALLOWED_TAGS.has(tag)) {
      while (el.firstChild) {
        node.insertBefore(el.firstChild, el);
      }
      node.removeChild(el);
      continue;
    }

    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      if (tag === 'A' && (name === 'href' || name === 'title' || name === 'target')) {
        if (name === 'href' && !isSafeUrl(attr.value)) {
          el.removeAttribute(attr.name);
        }
        continue;
      }
      if (tag === 'IMG' && (name === 'src' || name === 'alt' || name === 'title')) {
        if (name === 'src') {
          if (!isSafeUrl(attr.value)) {
            el.removeAttribute(attr.name);
          } else if (attr.value.trim().startsWith('/uploads/')) {
            el.setAttribute('src', resolveMediaUrl(attr.value.trim()));
          }
        }
        continue;
      }
      el.removeAttribute(attr.name);
    }

    if (tag === 'A') {
      el.setAttribute('rel', 'noopener noreferrer');
    }
  }
}

/**
 * Defense-in-depth client-side HTML sanitizer used for live admin previews
 * and before injecting server-sanitized blog HTML into the DOM.
 */
export function sanitizeBlogHtml(raw: string): string {
  if (!raw) return '';
  if (typeof DOMParser === 'undefined') return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'text/html');
  cleanNode(doc.body);
  return doc.body.innerHTML;
}
