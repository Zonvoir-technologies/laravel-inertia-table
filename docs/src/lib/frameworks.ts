import { getCollection, type CollectionEntry } from 'astro:content';

export const frameworkNames = { vue: 'Vue', react: 'React', svelte: 'Svelte' } as const;
export type Framework = keyof typeof frameworkNames;
export const frameworks = Object.keys(frameworkNames) as Framework[];

export function hasFrameworkExamples(entry: CollectionEntry<'docs'>) {
  return !entry.data.draft && !!entry.body?.includes('data-zv-lang="');
}

export function frameworkGuides() {
  return getCollection('docs', hasFrameworkExamples);
}
