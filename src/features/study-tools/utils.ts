import { Alert, Linking } from 'react-native';

/** Opens a PDF / web link in the system browser. Only http(s) URLs are allowed. */
export async function openExternal(url: string) {
  if (!/^https?:\/\//i.test(url)) return;
  try { await Linking.openURL(url); }
  catch { Alert.alert('Can’t open link', 'Please try again later.'); }
}

export const formatDate = (d?: Date) =>
  d ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d) : undefined;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const decode = (s: string) => s
  .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m);

export type Block = { kind: 'h' | 'p' | 'li'; text: string };

/**
 * Converts blog HTML into plain text blocks (headings, paragraphs, list items).
 * Deliberately simple: no HTML is rendered, so nothing from the API can execute or style the app.
 */
export function htmlToBlocks(html: string): Block[] {
  const marked = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<h[1-6][^>]*>/gi, '\n\u0001h')
    .replace(/<li[^>]*>/gi, '\n\u0001li')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|ul|ol|blockquote)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  return decode(marked)
    .split(/\n{2,}|(?=\n\u0001)/)
    .map(chunk => chunk.trim())
    .filter(Boolean)
    .map(chunk => {
      if (chunk.startsWith('\u0001h')) return { kind: 'h' as const, text: chunk.slice(2).trim() };
      if (chunk.startsWith('\u0001li')) return { kind: 'li' as const, text: chunk.slice(3).trim() };
      return { kind: 'p' as const, text: chunk.replace(/\s*\n\s*/g, '\n') };
    })
    .filter(b => b.text.length > 0);
}

/** First ~160 characters of plain text, for list previews. */
export const excerpt = (html: string, max = 160) => {
  const text = htmlToBlocks(html).filter(b => b.kind !== 'h').map(b => b.text).join(' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text;
};
