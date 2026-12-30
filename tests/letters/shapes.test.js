import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ALL_LETTERS, LAYERS, layerGeometry } from '@abc/shared/letters/letter.ts';
import { edgeGeometry } from '@abc/shared/theatre/paper.ts';

test('the face of a letter is flat for the light, so no splinters show on it', () => {
  for (const ch of ALL_LETTERS) for (const layer of Object.keys(LAYERS)) {
    const { position, normal } = layerGeometry(ch, layer).attributes;
    let face = 0;
    for (let i = 0; i < position.count; i++) if (Math.abs(position.getZ(i) - LAYERS[layer].front) < 1e-4) { face++; assert.equal(normal.getZ(i), 1, `${layer} of ${ch}`); }
    assert.ok(face, `${layer} of ${ch}`);
  }
});
test('a line along the hills has no teeth at the bends', () => {
  const top = [[-3, 0], [-2, 1], [-1.9, 1], [-1, -1], [0, 1], [0.2, 0.2], [3, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const layer = new THREE.Shape([...top, new THREE.Vector2(3, -12), new THREE.Vector2(-3, -12)]);
  const { position } = edgeGeometry([layer], 0.34).attributes, near = new THREE.Vector3(), at = new THREE.Vector3();
  assert.ok(position.count > 20);
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    const far = Math.min(...top.slice(1).map((b, k) => new THREE.Line3(new THREE.Vector3(top[k].x, top[k].y), new THREE.Vector3(b.x, b.y)).closestPointToPoint(at, true, near).distanceTo(at)));
    assert.ok(Math.abs(far - 0.17) < 0.004, `${at.x} ${at.y} is ${far} away`);
  }
});
