/** Smooth enough for paper. A faster screen would only heat the computer: some browsers copy every picture through the processor. */
const ENOUGH = 60;
/** Refreshes of the screen that make one measurement. */
const WINDOW = 12;

/**
 * Chooses the refreshes of the screen that get a new picture: all of them up to 90 Hz, every second one at
 * 120 and 144 Hz, every third one at 165 Hz. Equal steps look smoother than a rate that does not divide that of the screen.
 */
export function createPace() {
  let every = 0, refresh = Infinity, last: number | undefined, drawn = -Infinity;
  let times: number[] = [];
  /** `now` is the time of this refresh, in milliseconds. Says whether to draw. */
  return (now: number) => {
    if (last !== undefined) times.push(now - last);
    last = now;
    if (times.length === WINDOW) {
      // A computer that is busy drawing misses refreshes, so the short times show the screen, and only a shorter one is news.
      // Browsers may round them to whole milliseconds.
      refresh = Math.min(refresh, Math.max(1, times.sort((a, b) => a - b)[WINDOW / 4]!));
      every = Math.max(1, Math.floor(1000 / ENOUGH / refresh + 0.4));
      times = [];
    }
    // The first measurement is made before anything is drawn, while the computer keeps up with any screen.
    // Counted in time and not in calls, so a late picture does not make the next one later still.
    if (!every || (every > 1 && now - drawn < (every - 0.5) * refresh)) return false;
    drawn = now;
    return true;
  };
}
