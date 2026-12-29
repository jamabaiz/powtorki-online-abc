/** After this many tasks they get harder. */
export const HARDER_AFTER = 10;
/** Two of the harder tasks in a row that needed help make them easy again. */
const HELPED = 2;

/** Makes the tasks of a mode harder for a child who manages, and easier again for one who needs help. */
export function createLevel() {
  let tasks = 0, hard = false, helped = 0;
  const change = (to: boolean) => { hard = to; tasks = helped = 0; };
  return {
    get hard() { return hard; },
    /** Counts a finished task. */
    finish(withHelp: boolean) {
      tasks++;
      helped = withHelp ? helped + 1 : 0;
      if (!hard && tasks >= HARDER_AFTER) change(true);
      else if (hard && helped >= HELPED) change(false);
    },
  };
}
