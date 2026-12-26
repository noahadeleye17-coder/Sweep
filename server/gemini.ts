/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import handler from '../api/classify-subentries';

export async function geminiApiMiddleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = req.url || '';
  if (!url.startsWith('/api/classify-subentries')) {
    next();
    return;
  }

  await handler(req, res);
}
