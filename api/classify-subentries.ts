/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { IncomingMessage, ServerResponse } from 'node:http';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

const MAX_BODY_BYTES = 1_000_000;

type VercelRequest = IncomingMessage & { body?: unknown };

export interface GeminiClassification {
  id: string;
  recommendation: string;
  confidence: number;
  reason: string;
}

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

function parseClassificationArray(text: string): any[] {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) {
    throw new Error('Gemini response did not contain a JSON array.');
  }
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed)) {
    throw new Error('Gemini response was not a JSON array.');
  }
  return parsed;
}

export function buildClassificationPrompt(items: unknown[]): string {
  return `You are an expert Stellar blockchain assistant analyzing an account's subentries to help recover locked XLM reserves.
Here is the list of items found:
${JSON.stringify(items, null, 2)}

For each item, provide a JSON array of objects with keys:
- id: string
- recommendation: "REMOVE" | "KEEP" | "ASK_ME"
- confidence: number (0-100)
- reason: plain English explanation for why to remove or keep.

Respond ONLY with valid JSON array.`;
}

export async function classifySubentries(items: unknown[], apiKey: string): Promise<GeminiClassification[]> {
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: `models/${GEMINI_MODEL}`,
    contents: buildClassificationPrompt(items),
  });

  const parsed = parseClassificationArray(response.text || '');
  const classifications = parsed
    .filter((entry) => entry && typeof entry.id === 'string' && typeof entry.recommendation === 'string')
    .map((entry) => ({
      id: entry.id as string,
      recommendation: entry.recommendation as string,
      confidence: typeof entry.confidence === 'number' ? entry.confidence : 80,
      reason: typeof entry.reason === 'string' && entry.reason.trim() ? entry.reason.trim() : 'Analyzed by Gemini.',
    }));

  if (classifications.length === 0) {
    throw new Error('Gemini returned no valid classifications.');
  }

  return classifications;
}

export function logGeminiFailure(err: any) {
  // Never log the API key, request body, or raw provider error payloads.
  console.error('[Gemini API] classification failed:', {
    status: err?.status,
    code: err?.code,
    name: err?.name || 'Error',
  });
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
