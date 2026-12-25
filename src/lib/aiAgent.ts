/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SweepItem } from './stellar';

export type AIClassificationSource = 'GEMINI' | 'FALLBACK';

export interface AIClassificationResult {
  id: string;
  recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME';
  confidence: number;
  reason: string;
  source: AIClassificationSource;
  fallbackReason?: string;
}

function buildFallbackClassifications(items: SweepItem[]): Map<string, AIClassificationResult> {
  const resultMap = new Map<string, AIClassificationResult>();

  for (const item of items) {
    if (!item.isEligible) {
      resultMap.set(item.id, {
        id: item.id,
        recommendation: 'KEEP',
        confidence: 100,
        reason: item.ineligibilityReason || 'Ineligible for removal due to active balance or liabilities.',
        source: 'FALLBACK',
      });
    } else if (item.type === 'TRUSTLINE') {
      resultMap.set(item.id, {
        id: item.id,
        recommendation: 'REMOVE',
        confidence: 90,
        reason: `Empty trustline for ${item.assetCode}. Removing will unlock ${item.xlmLocked} XLM of your base reserve.`,
        source: 'FALLBACK',
      });
    } else if (item.type === 'OFFER') {
      resultMap.set(item.id, {
        id: item.id,
        recommendation: 'REMOVE',
        confidence: 85,
        reason: `Stale or open DEX offer #${item.offerId}. Cancelling will unlock 0.5 XLM.`,
        source: 'FALLBACK',
      });
    } else if (item.type === 'DATA_ENTRY') {
      resultMap.set(item.id, {
        id: item.id,
        recommendation: 'ASK_ME',
        confidence: 70,
        reason: `Custom data entry (${item.dataName}). Verify whether this metadata is still needed before removing to recover 0.5 XLM.`,
        source: 'FALLBACK',
      });
    } else {
      resultMap.set(item.id, {
        id: item.id,
        recommendation: 'KEEP',
        confidence: 95,
        reason: 'Claimable balance or active asset. Recommended to claim.',
        source: 'FALLBACK',
      });
    }
  }

  return resultMap;
}

/**
 * Ask the server-side Gemini endpoint to explain/rank scanned subentries.
 * The deterministic classification is always used as a clearly labelled fallback.
 * Eligibility & removal amounts remain strictly deterministic.
 */
export async function classifySubentriesWithAI(items: SweepItem[]): Promise<Map<string, AIClassificationResult>> {
  const fallbackMap = buildFallbackClassifications(items);
  if (!items || items.length === 0) {
    return fallbackMap;
  }

  let fallbackReason = 'Gemini request failed.';

  try {
    const response = await fetch('/api/classify-subentries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((i) => ({
          id: i.id,
          type: i.type,
          title: i.title,
          subtitle: i.subtitle,
          xlmLocked: i.xlmLocked,
          isEligible: i.isEligible,
        })),
      }),
    });

    let payload: any = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const serverError = typeof payload?.error === 'string' ? payload.error : `Server returned HTTP ${response.status}.`;
      const detail = typeof payload?.detail === 'string' ? ` (${payload.detail})` : '';
      fallbackReason = `${serverError}${detail}`;
      throw new Error(fallbackReason);
    }

    const classifications: any[] = Array.isArray(payload?.classifications) ? payload.classifications : [];
    if (classifications.length === 0) {
      fallbackReason = 'Gemini returned no classifications.';
      throw new Error(fallbackReason);
    }

    const resultMap = new Map(fallbackMap);
    const validRecommendations = new Set(['REMOVE', 'KEEP', 'ASK_ME']);
    const globalReason = 'Gemini did not return a classification for this item.';

    for (const entry of classifications) {
      if (!entry || typeof entry.id !== 'string' || !validRecommendations.has(entry.recommendation)) {
        continue;
      }
      if (!items.some((item) => item.id === entry.id)) {
        continue;
      }
      resultMap.set(entry.id, {
        id: entry.id,
        recommendation: entry.recommendation,
        confidence: typeof entry.confidence === 'number' ? entry.confidence : 80,
        reason: typeof entry.reason === 'string' && entry.reason.trim() ? entry.reason.trim() : 'Analyzed by Gemini.',
        source: 'GEMINI',
      });
    }

    let geminiCount = 0;
    for (const entry of resultMap.values()) {
      if (entry.source === 'GEMINI') {
        geminiCount += 1;
      } else {
        entry.fallbackReason = globalReason;
      }
    }

    if (geminiCount === 0) {
      fallbackReason = 'Gemini returned no valid classifications for these items.';
      throw new Error(fallbackReason);
    }

    return resultMap;
  } catch (err: any) {
    const reason = fallbackReason !== 'Gemini request failed.'
      ? fallbackReason
      : (typeof err?.message === 'string' && err.message ? err.message : 'Gemini request failed.');

    for (const entry of fallbackMap.values()) {
      entry.fallbackReason = reason;
    }

    console.warn('Gemini classification unavailable; using rule-based fallback labels:', reason);
    return fallbackMap;
  }
}
