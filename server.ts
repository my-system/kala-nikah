import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import {
  buildInvitationOgTags,
  injectOgTagsIntoHtml,
  type ParsedFirestoreRestInvitation,
} from './src/utils/ogMeta.ts';
import {
  fetchPublishedOgMetadata,
  loadFirebaseConfig,
  runAiConcierge,
  runAiThemeMatcher,
  SAFE_SLUG_REGEX,
  verifyStudioAiAccess,
  type AiConciergeRequest,
  type AiThemeMatcherRequest,
} from './src/utils/aiServerCore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
const REQUIRE_AI_AUTH = process.env.REQUIRE_AI_AUTH !== 'false';

const FIREBASE_CONFIG = loadFirebaseConfig(__dirname);

function resolveRequestOrigin(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const host = req.get('host');
  if (host) {
    return `${req.protocol}://${host}`.replace(/\/+$/, '');
  }
  return 'https://kalanikah.id';
}

async function renderHtmlWithOg(
  req: Request,
  res: Response,
  rawHtml: string,
  slugCandidate?: string
): Promise<void> {
  const origin = resolveRequestOrigin(req);
  const queryInvite = typeof req.query.invite === 'string' ? req.query.invite.trim().toLowerCase() : '';
  const slug = (slugCandidate || queryInvite || '').trim().toLowerCase();
  const guestName = typeof req.query.to === 'string' ? req.query.to : '';
  const requestUrl = `${origin}${req.originalUrl}`;

  let ogMeta: ParsedFirestoreRestInvitation | null = null;
  if (slug && SAFE_SLUG_REGEX.test(slug)) {
    ogMeta = await fetchPublishedOgMetadata(slug, FIREBASE_CONFIG);
  }

  const tags = buildInvitationOgTags({
    origin,
    slug: slug && SAFE_SLUG_REGEX.test(slug) ? slug : undefined,
    guestName,
    groomNickname: ogMeta?.groomNickname,
    brideNickname: ogMeta?.brideNickname,
    eventDate: ogMeta?.eventDate,
    venueShort: ogMeta?.venueShort,
    coverPhoto: ogMeta?.coverPhoto,
    requestUrl,
  });

  const finalHtml = injectOgTagsIntoHtml(rawHtml, tags);
  res.status(200).setHeader('Cache-Control', 'no-cache').type('html').send(finalHtml);
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);

  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://apis.google.com',
                'https://www.gstatic.com',
                'https://accounts.google.com',
              ],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
              mediaSrc: ["'self'", 'data:', 'blob:', 'https:'],
              connectSrc: [
                "'self'",
                'https://*.googleapis.com',
                'https://*.firebaseio.com',
                'https://*.firebasestorage.app',
                'wss://*.firebaseio.com',
              ],
              frameSrc: [
                "'self'",
                'https://accounts.google.com',
                'https://*.firebaseapp.com',
                'https://www.youtube-nocookie.com',
                'https://www.youtube.com',
              ],
              frameAncestors: [
                "'self'",
                'https://aistudio.google.com',
                'https://*.aistudio.google.com',
                'https://*.googleusercontent.com',
                'https://*.run.app',
              ],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '3mb' }));

  const aiConciergeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Terlalu banyak permintaan asisten AI dalam 15 menit terakhir. Silakan coba lagi sebentar lagi.',
    },
  });

  const aiMatcherLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 12,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Terlalu banyak analisis foto AI dalam 15 menit terakhir. Silakan coba lagi sebentar lagi.',
    },
  });

  app.post('/api/ai-concierge', aiConciergeLimiter, async (req, res) => {
    const authCheck = await verifyStudioAiAccess(
      req.get('authorization') || undefined,
      FIREBASE_CONFIG,
      REQUIRE_AI_AUTH
    );
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = (req.body || {}) as AiConciergeRequest;
    const result = await runAiConcierge(body, GEMINI_MODEL);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/ai-theme-matcher', aiMatcherLimiter, async (req, res) => {
    const authCheck = await verifyStudioAiAccess(
      req.get('authorization') || undefined,
      FIREBASE_CONFIG,
      REQUIRE_AI_AUTH
    );
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = (req.body || {}) as AiThemeMatcherRequest;
    const result = await runAiThemeMatcher(body, GEMINI_MODEL);
    res.status(result.status).json(result.payload);
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const cachedHtml = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : '';

    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    app.get('/u/:slug', async (req, res) => {
      await renderHtmlWithOg(req, res, cachedHtml, req.params.slug);
    });

    app.get('*', async (req, res) => {
      await renderHtmlWithOg(req, res, cachedHtml);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });

    app.get('/u/:slug', async (req, res, next) => {
      if (req.params.slug.includes('.')) {
        next();
        return;
      }
      try {
        const rawTemplate = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        await renderHtmlWithOg(req, res, transformed, req.params.slug);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.get('/', async (req, res, next) => {
      if (!req.query.invite) {
        next();
        return;
      }
      try {
        const rawTemplate = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        await renderHtmlWithOg(req, res, transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`KalaNikah server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KalaNikah server:', err);
  process.exit(1);
});
