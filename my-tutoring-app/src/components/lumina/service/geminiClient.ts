import { GoogleGenAI } from '@google/genai';
import 'server-only';
import { routeClient } from './aiProvider/router';
import { meterClient } from './spend/spendMeter';

if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY environment variable is not set');
}

// Routed: OpenAI or Gemini by what the call carries (aiProvider/router.ts).
// Metered: every call is priced into the daily ledger and automated sources stop at their cap (spendMeter.ts).
export const ai = meterClient(routeClient(new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })));
