import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildInvitationOgTags, injectOgTagsIntoHtml } from '../src/utils/ogMeta.ts';
import {
  fetchPublishedOgMetadata,
  loadFirebaseConfig,
  SAFE_SLUG_REGEX,
} from '../src/utils/aiServerCore.ts';

const FIREBASE_CONFIG = loadFirebaseConfig();

function resolveOrigin(req: IncomingMessage): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.trim()
      ? protoHeader.split(',')[0].trim()
      : 'https';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : '';
  if (host) {
    return `${proto}://${host}`.replace(/\/+$/, '');
  }
  return 'https://kala-nikah.vercel.app';
}

async function loadBaseHtml(origin: string): Promise<string> {
  const localDistPath = path.resolve(process.cwd(), 'dist', 'index.html');
  if (fs.existsSync(localDistPath)) {
    return fs.readFileSync(localDistPath, 'utf-8');
  }
  const rootIndexPath = path.resolve(process.cwd(), 'index.html');
  try {
    const resp = await fetch(`${origin}/index.html`);
    if (resp.ok) {
      return await resp.text();
    }
  } catch {
    // Fallback to bundled index.html
  }
  if (fs.existsSync(rootIndexPath)) {
    return fs.readFileSync(rootIndexPath, 'utf-8');
  }
  return '<!doctype html><html lang="id"><head><title>KalaNikah</title></head><body><div id="root"></div></body></html>';
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const origin = resolveOrigin(req);
  const urlObj = new URL(req.url || '/', origin);
  const rawSlug = (urlObj.searchParams.get('slug') || '').trim().toLowerCase();
  const guestName = urlObj.searchParams.get('to') || '';
  const slug = SAFE_SLUG_REGEX.test(rawSlug) ? rawSlug : '';

  const ogMeta = slug ? await fetchPublishedOgMetadata(slug, FIREBASE_CONFIG) : null;
  const tags = buildInvitationOgTags({
    origin,
    slug: slug || undefined,
    guestName,
    groomNickname: ogMeta?.groomNickname,
    brideNickname: ogMeta?.brideNickname,
    eventDate: ogMeta?.eventDate,
    venueShort: ogMeta?.venueShort,
    coverPhoto: ogMeta?.coverPhoto,
    requestUrl: slug
      ? `${origin}/u/${encodeURIComponent(slug)}${guestName ? `?to=${encodeURIComponent(guestName)}` : ''}`
      : `${origin}/`,
  });

  const baseHtml = await loadBaseHtml(origin);
  const finalHtml = injectOgTagsIntoHtml(baseHtml, tags);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.end(finalHtml);
}
