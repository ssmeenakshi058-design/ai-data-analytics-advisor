import type { IncomingMessage, ServerResponse } from 'node:http';
import { getActiveGeminiModel, isGeminiConfigured } from './_lib/geminiAdvisor.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  sendJson(res, 200, {
    status: 'ok',
    geminiConfigured: isGeminiConfigured(),
    model: getActiveGeminiModel(),
  });
}
