/**
 * A letter is three closed solids pressed into each other like an enamel pin: a navy plate,
 * a white plate and the coloured letter. Their front faces sit at different depths and never
 * coincide, so they neither flicker nor drift apart when the letter turns.
 */
export const LAYERS = {
  navy: { back: -0.13, front: -0.05, bevel: 0.012, segments: 2 },
  white: { back: -0.11, front: -0.01, bevel: 0.012, segments: 2 },
  body: { back: -0.09, front: 0.13, bevel: 0.035, segments: 6 },
} as const;
export type Layer = keyof typeof LAYERS;

/** Settings for three.js. The outline tool uses them too, to check every solid. */
export function extrusion(layer: Layer) {
  const { back, front, bevel, segments } = LAYERS[layer];
  return { depth: front - back - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments };
}
