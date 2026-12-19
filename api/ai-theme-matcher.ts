import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  loadFirebaseConfig,
  runAiThemeMatcher,
  verifyFirebaseBearerToken,
  type AiThemeMatcherRequest,
} from '../src/utils/aiServerCore.ts';

interface VercelReq extends IncomingMessage {
  body?: unknown;
}

const FIREBASE_CONFIG = loadFirebaseConfig();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
const REQUIRE_AI_AUTH = process.env.REQUIRE_AI_AUTH !== 'false';

async function readJsonBody(req: VercelReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (Buffer.concat(chunks).length > 3 * 1024 * 1024) break;
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf-8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function sendJson(res: ServerResponse, status: number, data: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export default async function handler(req: VercelReq, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const authHeader =
    typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;
  const authCheck = await verifyFirebaseBearerToken(authHeader, FIREBASE_CONFIG, REQUIRE_AI_AUTH);
  if (!authCheck.ok) {
    sendJson(res, authCheck.status, { error: authCheck.error });
    return;
  }

  const body = (await readJsonBody(req)) as AiThemeMatcherRequest;
  const result = await runAiThemeMatcher(body, GEMINI_MODEL);
  sendJson(res, result.status, result.payload);
}
