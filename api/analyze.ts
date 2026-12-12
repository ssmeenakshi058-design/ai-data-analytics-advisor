import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  MAX_PROFILE_BODY_BYTES,
  classifyGeminiError,
  generateGeminiAnalysis,
} from './_lib/geminiAdvisor.ts';
import { checkRateLimit, extractClientIp } from './_lib/rateLimit.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelLikeRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_PROFILE_BODY_BYTES) {
        throw new Error('PAYLOAD_TOO_LARGE');
      }
      return JSON.parse(req.body);
    }
    const serializedLen = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (serializedLen > MAX_PROFILE_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_PROFILE_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return null;
  return JSON.parse(raw);
}

export default async function handler(req: VercelLikeRequest, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, {
      error: 'Method not allowed. Send a POST request with a computed dataset profile.',
      code: 'METHOD_NOT_ALLOWED',
    });
    return;
  }

  const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);
  const limitStatus = checkRateLimit(clientIp);
  res.setHeader('X-RateLimit-Limit', String(limitStatus.limit));
  res.setHeader('X-RateLimit-Remaining', String(limitStatus.remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(limitStatus.resetAtMs / 1000)));

  if (!limitStatus.allowed) {
    res.setHeader('Retry-After', String(limitStatus.retryAfterSeconds));
    sendJson(res, 429, {
      error: `Request limit reached (${limitStatus.limit} analyses per window). Please wait ${limitStatus.retryAfterSeconds} seconds before running another Gemini analysis.`,
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfterSeconds: limitStatus.retryAfterSeconds,
    });
    return;
  }

  let body: { profile?: Record<string, unknown> } | null = null;
  try {
    body = (await readJsonBody(req)) as { profile?: Record<string, unknown> } | null;
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, {
        error: 'Dataset profile payload exceeds the 512 KB API request limit.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    sendJson(res, 400, {
      error: 'Request body must be valid JSON.',
      code: 'INVALID_JSON',
    });
    return;
  }

  if (!body || !body.profile || typeof body.profile !== 'object') {
    sendJson(res, 400, {
      error: 'Invalid request payload: expected a computed dataset profile object.',
      code: 'INVALID_PAYLOAD',
    });
    return;
  }

  try {
    const report = await generateGeminiAnalysis(body.profile);
    sendJson(res, 200, { report });
  } catch (err) {
    const classified = classifyGeminiError(err);
    sendJson(res, classified.status, {
      error: classified.message,
      code: classified.code,
    });
  }
}
