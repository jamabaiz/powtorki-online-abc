// Turns the drawings of assets/ into paper: every shape of the file is one sheet, laid on the one before it.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { drawing } from '@abc/assets/drawings.ts';
import { cut } from './paper.ts';

/** So many units of a drawing are one unit of the stage, which is about the height of a letter. */
export const UNITS = 100;
/** How far each sheet lies in front of the last one. */
const STEP = 0.012;
/** One shape of a drawing. Its `name` is the class in the file. */
export interface Part { name: string; color: string; opacity: number; shapes: THREE.Shape[]; element: SVGElement }

const loader = new SVGLoader(), drawings = new Map<string, { parts: Part[]; root: Element }>();
/** Files have y pointing down, the stage has it pointing up. */
const turn = (points: THREE.Vector2[]) => points.map(({ x, y }) => new THREE.Vector2(x / UNITS, -y / UNITS));
/** Reads a drawing once. */
export function read(path: string) {
  let read = drawings.get(path);
  if (!read) {
    const { paths, xml } = loader.parse(drawing(path)) as unknown as { paths: THREE.ShapePath[]; xml: Element };
    const parts = paths.map((p): Part => {
      const { node, style } = p.userData as unknown as { node: SVGElement; style: { fill: string; fillOpacity: number } };
      const shapes = p.toShapes().map((s) => {
        const { shape, holes } = s.extractPoints(40), flat = new THREE.Shape(turn(shape));
        flat.holes.push(...holes.map((h) => new THREE.Path(turn(h))));
        return flat;
      });
      return { name: node.getAttribute('class') ?? '', color: style.fill, opacity: style.fillOpacity, shapes, element: node };
    });
    drawings.set(path, read = { parts, root: xml });
  }
  return read;
}
/** Everything that a prop is made of, in one flat geometry. */
export const flat = (path: string) => new THREE.ShapeGeometry(read(path).parts.flatMap((p) => p.shapes));

/**
 * A drawing as paper: `prop('themes/underwater/fish', { body: '#ff8fb8' })`. The colours replace those in the file, by the
 * names of the shapes there. What is half transparent in the file becomes a thin film instead of paper.
 */
export function prop(path: string, colors: Readonly<Record<string, string>> = {}, depth = 0.05) {
  const group = new THREE.Group();
  read(path).parts.forEach(({ name, color, opacity, shapes }, i) => {
    const mine = colors[name] ?? color;
    const sheet = opacity === 1 ? cut(shapes, mine, depth) : new THREE.Mesh(new THREE.ShapeGeometry(shapes), new THREE.MeshBasicMaterial({ color: mine, transparent: true, opacity }));
    sheet.userData.own = true;
    sheet.position.z = i * STEP;
    group.add(sheet);
  });
  return group;
}
