const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&rarr;': '→',
  '&larr;': '←',
  '&middot;': '·',
  '&bull;': '•',
  '&mdash;': '—',
  '&ndash;': '–',
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&[a-z]+;|&#39;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity);
}

/**
 * Convert the raw HTML that some doc pages embed (API method lists, hero banners,
 * link cards) into plain Markdown. Text inside ``` fences is left untouched, because
 * it holds code samples such as Vue templates whose tags must be preserved.
 */
function htmlToMarkdown(html: string): string {
  // Convert <pre><code> blocks first and park them behind placeholders, so the tag and
  // entity handling below cannot alter the code (e.g. strip a decoded `<T>` or bold `<b>`).
  const codeBlocks: string[] = [];
  let text = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(svg|script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, code) => {
      const source = decodeEntities(code.replace(/<[^>]+>/g, '')).trim();
      return `\n\n\u0001${codeBlocks.push(`\`\`\`\n${source}\n\`\`\``) - 1}\u0001\n\n`;
    })
    .replace(/<summary[^>]*>([\s\S]*?)<\/summary>/gi, (_, inner) => `\n\n#### ${inner.trim()}\n\n`)
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, inner) => `\n\n${'#'.repeat(Math.max(Number(level), 2))} ${inner.trim()}\n\n`)
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, code) => `\`${code}\``)
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag, inner) => `**${inner.trim()}**`)
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag, inner) => `*${inner.trim()}*`)
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
      const label = inner.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      return label ? `[${label}](${href})` : '';
    })
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|ul|ol|li|details|section|table|tr|h[1-6])>/gi, '\n')
    .replace(/<(p|div|ul|ol|details|section|table|tr)\b[^>]*>/gi, '\n')
    .replace(/<\/?(td|th)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  text = decodeEntities(text).replace(/\u0001(\d+)\u0001/g, (_, index) => codeBlocks[Number(index)]);

  // HTML blocks are indented for readability in the source; that indentation would
  // turn the text into Markdown code blocks, so strip it outside fences.
  let inFence = false;
  return text
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line.trim();
      }
      return inFence ? line : line.replace(/^[ \t]+/, '').replace(/[ \t]+$/, '');
    })
    .join('\n');
}

/** Turn a doc page's Markdown body into clean, LLM-friendly Markdown. */
export function toPlainMarkdown(body: string): string {
  const parts: string[] = [];
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let buffer: string[] = [];
  let fence: string | null = null;

  const flushProse = () => {
    if (!buffer.length) return;
    // Protect Markdown inline code (e.g. `<script setup>` or `<=`) so tag stripping
    // cannot eat its contents; restore it after the HTML has been converted.
    const codeSpans: string[] = [];
    const protectedProse = buffer
      .join('\n')
      .replace(/(`+)(?!`)([^\n]*?[^`\n])\1(?!`)/g, (span) => `\u0000${codeSpans.push(span) - 1}\u0000`);
    parts.push(htmlToMarkdown(protectedProse).replace(/\u0000(\d+)\u0000/g, (_, index) => codeSpans[Number(index)]));
    buffer = [];
  };

  for (const line of lines) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence === null && marker) {
      flushProse();
      fence = marker;
      parts.push(line);
    } else if (fence !== null) {
      parts.push(line);
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null;
    } else {
      buffer.push(line);
    }
  }
  flushProse();

  return parts
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
