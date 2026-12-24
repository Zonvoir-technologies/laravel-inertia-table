import { fromHtml } from 'hast-util-from-html';
import { sanitize, defaultSchema } from 'hast-util-sanitize';
import { toHtml } from 'hast-util-to-html';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import php from 'highlight.js/lib/languages/php';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

for (const [name, grammar] of Object.entries({ bash, css, diff, javascript, json, php, sql, typescript, xml, yaml })) {
  hljs.registerLanguage(name, grammar);
}
hljs.registerAliases(['vue', 'html'], { languageName: 'xml' });
hljs.registerAliases(['jsx', 'react'], { languageName: 'javascript' });
hljs.registerAliases('tsx', { languageName: 'typescript' });
hljs.registerAliases('yml', { languageName: 'yaml' });
hljs.registerAliases('sh', { languageName: 'bash' });

const blogSanitizeSchema = {
  ...defaultSchema,
  strip: ['script', 'style', 'iframe', 'object', 'template'],
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto'],
    src: ['http', 'https'],
  },
};

type Node = ReturnType<typeof fromHtml>['children'][number];

function text(node: Node): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(text).join('');
  return '';
}

export function renderArticle(html: string) {
  const tree = sanitize(fromHtml(html, { fragment: true }), blogSanitizeSchema);
  const ids = new Set<string>();
  const idMap = new Map<string, string>();
  const clobberPrefix = blogSanitizeSchema.clobberPrefix ?? '';

  function format(node: Node): void {
    if (node.type !== 'element') return;
    if (/^h[1-6]$/.test(node.tagName)) {
      const depth = Math.max(2, Number(node.tagName[1]));
      const label = text(node).trim();
      const base = 'article-' + (label.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section');
      let id = base;
      for (let suffix = 2; ids.has(id); suffix++) id = `${base}-${suffix}`;
      ids.add(id);
      const original = typeof node.properties.id === 'string' ? node.properties.id : '';
      if (original) {
        if (!idMap.has(original)) idMap.set(original, id);
        if (clobberPrefix && original.startsWith(clobberPrefix)) {
          const unprefixed = original.slice(clobberPrefix.length);
          if (unprefixed && !idMap.has(unprefixed)) idMap.set(unprefixed, id);
        }
      }
      node.tagName = `h${depth}`;
      node.properties.id = id;
    }
    if (node.tagName === 'img') {
      node.properties.loading = 'lazy';
      node.properties.decoding = 'async';
      node.properties.alt ??= '';
    }
    if (node.tagName === 'a' && typeof node.properties.href === 'string' && /^https?:\/\//i.test(node.properties.href)) {
      node.properties.rel = ['noopener', 'noreferrer'];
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
          code.properties.className = ['hljs', `language-${name}`];
        }
      }
    }
    node.children.forEach(format);
  }

  function rewriteFragments(node: Node): void {
    if (node.type !== 'element') return;
    if (node.tagName === 'a' && typeof node.properties.href === 'string' && node.properties.href.startsWith('#')) {
      const fragment = node.properties.href.slice(1);
      let decoded = fragment;
      try { decoded = decodeURIComponent(fragment); } catch { /* keep the raw fragment */ }
      const target = idMap.get(decoded) ?? idMap.get(fragment);
      if (target) node.properties.href = `#${target}`;
    }
    node.children.forEach(rewriteFragments);
  }

  if (tree.type === 'root') {
    tree.children.forEach(format);
    if (idMap.size > 0) tree.children.forEach(rewriteFragments);
  }
  return toHtml(tree);
}
