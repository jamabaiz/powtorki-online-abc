// Turns the drawings of assets/ into paper: every shape of the file is one sheet, laid on the one before it.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawing } from '@abc/assets/drawings.ts';
import { LIT, cut, paper } from './paper.ts';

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
    // A film has no depth, so it lies on the paper under it.
    sheet.position.z = i * STEP + (opacity === 1 ? 0 : depth);
    group.add(sheet);
  });
  return group;
}

/** Leaves out points that a line between their neighbours would hide anyway. */
function thin(points: THREE.Vector2[]) {
  const kept: THREE.Vector2[] = [];
  let skipped: THREE.Vector2[] = [];
  points.forEach((p, i) => {
    const from = kept.at(-1), to = points[(i + 1) % points.length]!;
    if (from) {
      const w = to.x - from.x, h = to.y - from.y, long = Math.hypot(w, h);
      skipped.push(p);
      if (long && long < 1 && skipped.every((q) => Math.abs((q.x - from.x) * h - (q.y - from.y) * w) / long < 0.003)) return;
    }
    kept.push(p); skipped = [];
  });
  return kept.length > 2 ? kept : points;
}
/**
 * The same as `prop`, but all its paper is one mesh with one material, so the graphics card draws it in one go. For scenery
 * with many drawings at once. Its sheets cannot be moved or painted later.
 */
export function solid(path: string, colors: Readonly<Record<string, string>> = {}, depth = 0.05) {
  const group = new THREE.Group(), sheets: THREE.BufferGeometry[] = [];
  read(path).parts.forEach(({ name, color, opacity, shapes }, i) => {
    const flat = shapes.map((s) => { const { shape, holes } = s.extractPoints(1), flat = new THREE.Shape(thin(shape)); flat.holes.push(...holes.map((h) => new THREE.Path(thin(h)))); return flat; });
    const mine = new THREE.Color(colors[name] ?? color);
    if (opacity !== 1) {
      const film = new THREE.Mesh(new THREE.ShapeGeometry(flat), new THREE.MeshBasicMaterial({ color: mine, transparent: true, opacity }));
      film.userData.own = true;
      film.position.z = i * STEP + depth;
      group.add(film);
      return;
    }
    const sheet = new THREE.ExtrudeGeometry(flat, { depth, bevelEnabled: false }), count = sheet.attributes.position!.count, tint = new Float32Array(count * 3);
    // The first group of an extruded shape holds its two faces, the second one the cut edges, which are lighter.
    for (const { start, count: size, materialIndex } of sheet.groups) for (let v = start; v < start + size; v++) mine.toArray(tint, v * 3), materialIndex && [0, 1, 2].forEach((c) => { tint[v * 3 + c]! *= 1.25; });
    sheet.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    sheets.push(sheet.translate(0, 0, i * STEP));
  });
  const material = paper('#ffffff');
  material.color.setScalar(LIT);
  material.vertexColors = true;
  const mesh = new THREE.Mesh(mergeGeometries(sheets), material);
  sheets.forEach((sheet) => sheet.dispose());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.own = true;
  return group.add(mesh);
}
