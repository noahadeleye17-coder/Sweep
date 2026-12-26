/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import { GEMINI_MODEL, classifySubentries, logGeminiFailure } from '../server/gemini';

const MAX_BODY_BYTES = 1_000_000;

type VercelRequest = IncomingMessage & { body?: unknown };

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function readRawBodyFromStream(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
        reject(new Error('Request body too large.'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function readRawBody(req: VercelRequest): Promise<string> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body;
    }
    if (Buffer.isBuffer(req.body)) {
      return req.body.toString('utf8');
    }
    return JSON.stringify(req.body);
  }
  return readRawBodyFromStream(req);
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    sendJson(res, 503, { error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }

  let items: unknown[];
  try {
    const rawBody = await readRawBody(req);
    const body = JSON.parse(rawBody || '{}');
    items = Array.isArray(body?.items) ? body.items : [];
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body.' });
    return;
  }

  if (items.length === 0) {
    sendJson(res, 200, { source: 'GEMINI', model: GEMINI_MODEL, classifications: [] });
    return;
  }

  try {
    const classifications = await classifySubentries(items, apiKey);
    sendJson(res, 200, { source: 'GEMINI', model: GEMINI_MODEL, classifications });
  } catch (err: any) {
    logGeminiFailure(err);
    sendJson(res, 502, {
      error: 'Gemini classification failed.',
      detail: err?.status ? `HTTP ${err.status}` : 'Server request failed.',
    });
  }
}
