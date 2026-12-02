/** @file Width limits of the AI Assistant panel, so it can grow for the demo without hiding the case. */

export const DEFAULT_ASSISTANT_WIDTH_PIXELS = 400;

const MINIMUM_ASSISTANT_WIDTH_PIXELS = 320;

// The dispute queue (280 px) and a readable case column (about 440 px) always stay visible.
const SPACE_KEPT_FOR_CASE_PIXELS = 720;

export const ASSISTANT_WIDTH_KEYBOARD_STEP_PIXELS = 40;

export function clampAssistantWidth(requestedWidthPixels: number, viewportWidthPixels: number): number {
  const maximumWidthPixels = Math.max(MINIMUM_ASSISTANT_WIDTH_PIXELS, viewportWidthPixels - SPACE_KEPT_FOR_CASE_PIXELS);

  return Math.round(Math.min(Math.max(requestedWidthPixels, MINIMUM_ASSISTANT_WIDTH_PIXELS), maximumWidthPixels));
}
