import { fromHtml } from 'hast-util-from-html';
import { sanitize, defaultSchema } from 'hast-util-sanitize';
import { toHtml } from 'hast-util-to-html';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import php from 'highlight.js/lib/languages/php';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';

for (const [name, grammar] of Object.entries({ bash, javascript, json, php, typescript, xml })) {
  hljs.registerLanguage(name, grammar);
}
hljs.registerAliases(['vue', 'html'], { languageName: 'xml' });
hljs.registerAliases(['jsx', 'react'], { languageName: 'javascript' });
hljs.registerAliases('tsx', { languageName: 'typescript' });

type Node = ReturnType<typeof fromHtml>['children'][number];

function text(node: Node): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(text).join('');
  return '';
}

export function renderArticle(html: string) {
  const tree = sanitize(fromHtml(html, { fragment: true }), {
    ...defaultSchema,
    strip: ['script', 'style', 'iframe', 'object', 'template'],
  });
  const ids = new Set<string>();

  function format(node: Node): void {
    if (node.type !== 'element') return;
    if (/^h[1-6]$/.test(node.tagName)) {
      const depth = Math.max(2, Number(node.tagName[1]));
      const label = text(node).trim();
      const base = 'article-' + (label.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section');
      let id = base;
      for (let suffix = 2; ids.has(id); suffix++) id = `${base}-${suffix}`;
      ids.add(id);
      node.tagName = `h${depth}`;
      node.properties.id = id;
    }
    if (node.tagName === 'img') {
      node.properties.loading = 'lazy';
      node.properties.decoding = 'async';
      node.properties.alt ??= '';
    }
    if (node.tagName === 'pre') {
      const code = node.children[0];
      if (code?.type === 'element' && code.tagName === 'code') {
        const classes = code.properties.className;
        const language = Array.isArray(classes) ? classes.find((name) => String(name).startsWith('language-')) : undefined;
        const name = String(language ?? '').slice(9);
        if (name && hljs.getLanguage(name)) {
          const result = fromHtml(hljs.highlight(text(code), { language: name, ignoreIllegals: true }).value, { fragment: true });
          code.children = result.children.filter((child) => child.type === 'element' || child.type === 'text');
          code.properties.className = ['hljs'];
        }
      }
    }
    node.children.forEach(format);
  }

  if (tree.type === 'root') tree.children.forEach(format);
  return toHtml(tree);
}
