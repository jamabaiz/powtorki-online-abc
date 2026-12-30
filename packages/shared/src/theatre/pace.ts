/** Smooth enough for paper. A faster screen would only heat the computer: some browsers copy every picture through the processor. */
const ENOUGH = 60;
/** Refreshes of the screen that make the first measurement, and each later one. */
const FIRST = 12, LATER = 60;

/**
 * Chooses the refreshes of the screen that get a new picture: all of them up to 90 Hz, every second one at
 * 120 and 144 Hz, every third one at 165 Hz. Equal steps look smoother than a rate that does not divide that of the screen.
 */
export function createPace() {
  let every = 0, refresh = Infinity, last: number | undefined, drawn = -Infinity;
  let times: number[] = [];
  function measure(time: number) {
    // Drawing may make the next refresh late, so where some are left out only the time after those counts.
    if (every < 2 || last !== drawn) times.push(time);
    if (times.length < (every ? LATER : FIRST)) return;
    times.sort((a, b) => a - b);
    // Browsers also report refreshes in quick bursts, for example after a hitch. The middle value of a long measurement ignores
    // them. The first one is short and made while the page still loads. It takes a low value: one that is too low shows itself
    // in the next measurement, but one that is too high would leave no refresh out, and so nothing to measure by.
    const typical = Math.max(1, times[times.length / (every ? 2 : 4)]!);
    times = [];
    // Where every refresh is drawn, a longer time may come from the drawing, and only a shorter one is news.
    refresh = every === 1 ? Math.min(refresh, typical) : typical;
    every = Math.max(1, Math.floor(1000 / ENOUGH / refresh + 0.4));
  }
  /** `now` is the time of this refresh, in milliseconds. Says whether to draw. */
  return (now: number) => {
    if (last !== undefined) measure(now - last);
    last = now;
    // The first measurement is made before anything is drawn, while the computer keeps up with any screen.
    // Counted in time and not in calls, so a late picture does not make the next one later still.
    if (!every || (every > 1 && now - drawn < (every - 0.5) * refresh)) return false;
    drawn = now;
    return true;
  };
}
