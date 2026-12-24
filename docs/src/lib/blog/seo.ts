import { siteConfig } from '../seo/config';
import type { BlogSeoConfig } from './blogSeo';

export function blogSeoConfig(site?: URL): BlogSeoConfig {
  return {
    site_url: site?.href ?? siteConfig.siteUrl,
    site_name: siteConfig.name,
    default_social_image: siteConfig.defaultOgImage,
    language: siteConfig.defaultLocale,
    publisher: siteConfig.company,
  };
}

export function serializeJsonLd(schema: Record<string, unknown>): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}
