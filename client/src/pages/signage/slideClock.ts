/** Length of one slide, in milliseconds */
export const SLIDE_DURATION_MS = 20000;

/** Offset of the cards display from the announcements display, so they never change at the same instant */
export const CARDS_OFFSET_MS = 10000;

/**
 * Derives the slide cycle number and progress (0-100) from the system clock so
 * that multiple signage screens stay in step without talking to each other.
 */
export function slideClockState(offsetMs: number = 0) {
  const elapsed = Date.now() - offsetMs;
  const cycle = Math.floor(elapsed / SLIDE_DURATION_MS);
  const progress = ((elapsed - cycle * SLIDE_DURATION_MS) / SLIDE_DURATION_MS) * 100;
  return { cycle, progress };
}
