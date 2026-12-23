/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';
import { SweepItem } from './stellar';

export interface AIClassificationResult {
  id: string;
  recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME';
  confidence: number;
  reason: string;
}

/**
 * Use Gemini AI to classify scanned subentries and provide plain-English reasons.
 * Enforces the safety rule: LLM only explains and ranks; eligibility & removal amounts are strictly deterministic.
 */
export async function classifySubentriesWithAI(
  items: SweepItem[],
  apiKey?: string
): Promise<Map<string, { recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME'; confidence: number; reason: string }>> {
  const resultMap = new Map<string, { recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME'; confidence: number; reason: string }>();

  if (!items || items.length === 0) {
    return resultMap;
  }

  // Fallback default classifications if API key is not present or error occurs
  for (const item of items) {
    if (!item.isEligible) {
      resultMap.set(item.id, {
        recommendation: 'KEEP',
        confidence: 100,
        reason: item.ineligibilityReason || 'Ineligible for removal due to active balance or liabilities.',
      });
    } else if (item.type === 'TRUSTLINE') {
      resultMap.set(item.id, {
        recommendation: 'REMOVE',
        confidence: 90,
        reason: `Empty trustline for ${item.assetCode}. Removing will unlock ${item.xlmLocked} XLM of your base reserve.`,
      });
    } else if (item.type === 'OFFER') {
      resultMap.set(item.id, {
        recommendation: 'REMOVE',
        confidence: 85,
        reason: `Stale or open DEX offer #${item.offerId}. Cancelling will unlock 0.5 XLM.`,
      });
    } else if (item.type === 'DATA_ENTRY') {
      resultMap.set(item.id, {
        recommendation: 'ASK_ME',
        confidence: 70,
        reason: `Custom data entry (${item.dataName}). Verify whether this metadata is still needed before removing to recover 0.5 XLM.`,
      });
    } else {
      resultMap.set(item.id, {
        recommendation: 'KEEP',
        confidence: 95,
        reason: 'Claimable balance or active asset. Recommended to claim.',
      });
    }
  }

  // If GEMINI_API_KEY is available, enhance with AI analysis
  try {
    const key = apiKey || import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!key) {
      return resultMap;
    }

    const ai = new GoogleGenAI({ apiKey: key });
    const prompt = `You are an expert Stellar blockchain assistant analyzing an account's subentries to help recover locked XLM reserves.
Here is the list of items found:
${JSON.stringify(items.map(i => ({ id: i.id, type: i.type, title: i.title, subtitle: i.subtitle, xlmLocked: i.xlmLocked, isEligible: i.isEligible })), null, 2)}

For each item, provide a JSON array of objects with keys:
- id: string
- recommendation: "REMOVE" | "KEEP" | "ASK_ME"
- confidence: number (0-100)
- reason: plain English explanation for why to remove or keep.

Respond ONLY with valid JSON array.`;

    const response = await ai.models.generateContent({
      model: 'models/gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text || '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed: AIClassificationResult[] = JSON.parse(jsonMatch[0]);
      for (const res of parsed) {
        if (res.id && res.recommendation) {
          resultMap.set(res.id, {
            recommendation: res.recommendation,
            confidence: res.confidence || 80,
            reason: res.reason || 'Analyzed by Stellar AI agent.',
          });
        }
      }
    }
  } catch (err) {
    console.warn('Gemini AI classification fallback used due to network/API error:', err);
  }

  return resultMap;
}
