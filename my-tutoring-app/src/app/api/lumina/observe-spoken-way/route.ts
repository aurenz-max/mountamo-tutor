import { observationRoute } from '@/components/lumina/service/typesafe/observationRoute';
import { spokenWayKind } from '@/components/lumina/service/typesafe/observeSpokenWay';
import { validSpokenWayRequest } from '@/components/lumina/components/live-activity/runtime/spokenWayContract';

/** Advisory: which of the item's known ways of solving a "how did you know?" reply describes. Judges no credit. */
export const POST = observationRoute(spokenWayKind, validSpokenWayRequest, { maxBytes: 16000, noun: 'explanation' });
