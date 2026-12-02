/** @file Badge colour for each dispute status, shared by the queue and the case header. */
import type { DisputeStatus } from '@actwise/shared/disputes';
import type { BadgeTone } from '../ui/Badge.tsx';

export const BADGE_TONE_BY_DISPUTE_STATUS: Readonly<Record<DisputeStatus, BadgeTone>> = {
  open: 'caution',
  in_review: 'info',
  resolved: 'safe',
};
