import 'server-only';
import { createAiClient } from './aiProvider/router';
import { meterClient } from './spend/spendMeter';

/**
 * The one AI client of the app. It talks to OpenAI (aiProvider/router.ts); generators write their request and schema in the
 * shapes of `aiProvider/aiTypes.ts`, which the adapter translates. Metered: every call is priced into the daily ledger, and automated
 * sources stop at their cap (spendMeter.ts).
 */
export const ai = meterClient(createAiClient());
