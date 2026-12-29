import { after } from '../theatre/index.ts';

/** One stay of a child in a mode. What was planned for it does not happen after the child has left. */
export function createVisits() {
  let visit = 0;
  return {
    leave() { visit++; },
    later(wait: number, f: () => void) { const v = visit; after(wait, () => { if (v === visit) f(); }); },
  };
}
