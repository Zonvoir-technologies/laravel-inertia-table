import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { toPlainMarkdown } from '../lib/llms/markdown';

export const prerender = true;

const SITE = 'https://zonvoir-table.com';

/** Pages that are not documentation: the marketing homepage and legal pages. */
const EXCLUDED_IDS = new Set(['index', 'privacy-policy', 'terms-and-conditions']);

const routeFor = (id: string) => (id === 'index' ? '/' : `/${id.replace(/\/index$/, '')}/`);

/**
 * Full-text companion to /llms.txt: every documentation page as Markdown in one file,
 * in the same order as the links in llms.txt, so AI tools can load all docs in one request.
 */
export const GET: APIRoute = async () => {
  const llmsIndex = fs.readFileSync(path.resolve(process.cwd(), 'public/llms.txt'), 'utf8');
  const title = llmsIndex.match(/^# (.+)$/m)?.[1] ?? 'Zonvoir Table';
  const summary = llmsIndex.match(/^> (.+)$/m)?.[1] ?? '';

  // Order pages as llms.txt lists them; pages it does not list go at the end.
  const linkOrder = [...llmsIndex.matchAll(/\]\(https:\/\/zonvoir-table\.com(\/[^)#\s]*)\)/g)].map((m) => m[1]);
  const rank = (route: string) => {
    const index = linkOrder.indexOf(route);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };

  const pages = (await getCollection('docs'))
    .filter((entry) => !EXCLUDED_IDS.has(entry.id) && !entry.data.draft)
    .map((entry) => ({ entry, route: routeFor(entry.id) }))
    .sort((a, b) => rank(a.route) - rank(b.route) || a.route.localeCompare(b.route));

  const sections = pages.map(({ entry, route }) => {
    const description = entry.data.description ? `\n\n> ${entry.data.description}` : '';
    return `# ${entry.data.title}\n\nSource: ${SITE}${route}${description}\n\n${toPlainMarkdown(entry.body ?? '')}`;
  });

  const header = [
    `# ${title} — Full Documentation`,
    summary && `> ${summary}`,
    `This file contains the complete text of every documentation page. For the curated index, see ${SITE}/llms.txt.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return new Response(`${header}\n\n---\n\n${sections.join('\n\n---\n\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
