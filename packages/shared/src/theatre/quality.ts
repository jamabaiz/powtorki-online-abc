/** What the renderer may give up on a slow computer. */
export interface Settings { pixelRatio: number; shadows: boolean }

/** Slower than this is visibly not smooth. 60 frames per second take 16.7 ms each. */
const SLOW = 24;
/** Frames that make one measurement. */
const WINDOW = 60;
/** A setting stays lowered only when frames get at least this much shorter. */
const HELPS = 0.92;

/**
 * Watches frame times and lowers the resolution step by step, then turns shadows off. A change that
 * does not help is taken back: then the screen itself is slow, or the cause lies elsewhere.
 */
export function createQuality(pixelRatio: number, apply: (settings: Settings) => void) {
  let settings: Settings = { pixelRatio, shadows: true };
  let trials: Partial<Settings>[] = [...[1.5, 1.25, 1, 0.75].filter((r) => r < pixelRatio).map((r) => ({ pixelRatio: r })), { shadows: false }];
  let before: { settings: Settings; time: number } | null = null;
  let times: number[] = [];
  const change = (next: Settings) => { settings = next; apply(next); };
  return {
    get settings() { return settings; },
    /** `time` is how long the last frame took, in milliseconds. */
    frame(time: number) {
      times.push(time);
      if (times.length < WINDOW) return;
      // The middle value ignores single hitches, such as a scene being built.
      const typical = times.sort((a, b) => a - b)[WINDOW / 2]!;
      times = [];
      if (before && typical > before.time * HELPS) {
        const wasResolution = before.settings.shadows === settings.shadows;
        change(before.settings);
        if (wasResolution) trials = trials.filter((t) => t.pixelRatio === undefined);
        before = null;
        return;
      }
      before = null;
      const trial = trials[0];
      if (typical <= SLOW || !trial) return;
      trials = trials.slice(1);
      before = { settings, time: typical };
      change({ ...settings, ...trial });
    },
  };
}
