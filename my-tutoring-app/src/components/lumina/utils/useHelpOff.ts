'use client';

import { useSyncExternalStore } from 'react';
import { HELP_ON, helpOff, subscribeHelpOff, type HelpOff } from './helpAvailability';

export const useHelpOff = (): HelpOff => useSyncExternalStore(subscribeHelpOff, helpOff, () => HELP_ON);
