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

/** Matches the opening or closing marker of a fenced code block (``` or ~~~). */
const FENCE_MARKER = /^\s*(`{3,}|~{3,})/;

const closesFence = (line: string, fence: string, marker: string | undefined) =>
  !!marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker;

/**
 * Collapse runs of blank lines to one, but only outside fenced code blocks, so code
 * samples keep their original spacing.
 */
function collapseBlankLines(text: string): string {
  const output: string[] = [];
  let fence: string | null = null;
  let previousBlank = false;

  for (const line of text.split('\n')) {
    const marker = line.match(FENCE_MARKER)?.[1];
    if (fence !== null) {
      output.push(line);
      if (closesFence(line, fence, marker)) fence = null;
      previousBlank = false;
      continue;
    }
    if (marker) fence = marker;
    const blank = line.trim() === '';
    if (!(blank && previousBlank)) output.push(line);
    previousBlank = blank;
  }

  return output.join('\n');
}

/**
 * Convert the raw HTML that some doc pages embed (API method lists, hero banners,
 * link cards) into plain Markdown. Markdown fences never reach this function, and
 * <pre><code> blocks are set aside before any tag handling, so code is never altered.
 */
function htmlToMarkdown(html: string): string {
  // Convert <pre><code> blocks first and park them behind placeholders, so the tag and
  // entity handling below cannot alter the code (e.g. strip a decoded `<T>` or bold `<b>`).
  const codeBlocks: string[] = [];
  const text = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(svg|script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, code) => {
      const source = decodeEntities(code.replace(/<[^>]+>/g, '')).trim();
      return `\n\n\u0001${codeBlocks.push(`\`\`\`\n${source}\n\`\`\``) - 1}\u0001\n\n`;
    })
    // HTML blocks are indented for readability in the source. Left in place, that
    // indentation would turn their text into Markdown code blocks. Only lines that start
    // with a tag are dedented, so indented Markdown (e.g. nested list items) keeps its structure.
    .replace(/^[ \t]+(?=<)/gm, '')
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

  // Tidy the prose (trailing spaces, blank-line runs) before the code goes back in.
  const prose = decodeEntities(text)
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
  return prose.replace(/\u0001(\d+)\u0001/g, (_, index) => codeBlocks[Number(index)]);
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
    const marker = line.match(FENCE_MARKER)?.[1];
    if (fence === null && marker) {
      flushProse();
      fence = marker;
      parts.push(line);
    } else if (fence !== null) {
      parts.push(line);
      if (closesFence(line, fence, marker)) fence = null;
    } else {
      buffer.push(line);
    }
  }
  flushProse();

  return collapseBlankLines(parts.join('\n')).trim();
}
