import assert from "node:assert/strict";
import test from "node:test";
import { createFloor } from "../src/studio/paths.js";
import { bounds, furniture, start, stations } from "../src/studio/layout.js";

const room = [0, 0, 10, 10];
const desk = [3, 2, 7, 7];
const floor = createFloor(room, [desk]);

function checkPath(floor, start, end) {
  const path = floor.route(start, end);
  let [x, z] = start;
  for (const [u, v] of path) {
    for (let i = 1; i <= 100; i++) {
      assert.ok(floor.walkable(x + (u - x) * i / 100, z + (v - z) * i / 100));
    }
    [x, z] = [u, v];
  }
  assert.deepEqual(path.at(-1), end);
  return path;
}

test("keyboard movement slides along furniture and stops at walls", () => {
  assert.equal(floor.walkable(4, 4), false);
  assert.equal(floor.walkable(-1, 4), false);
  assert.deepEqual(floor.slide(2.9, 5, 0.2, 0.2), [3, 5.2]);
  assert.deepEqual(floor.slide(9, 5, -9, 0), [7, 5]);
  assert.deepEqual(floor.slide(4, 8, 1, -3), [5, 7]);
  assert.deepEqual(floor.slide(1, 9, -2, 2), [0, 10]);
});

test("direct paths skip the starting point and clamp off-floor taps", () => {
  assert.deepEqual(floor.route([1, 1], [1, 1]), []);
  assert.deepEqual(floor.route([1, 1], [12, -3]), [[10, 0]]);
  assert.deepEqual(floor.route([1, 4], [4, 4]), [[3, 4]]);
});

test("autowalk takes the shorter route around the desk", () => {
  assert.deepEqual(checkPath(floor, [1, 3], [9, 3]), [[3, 2], [7, 2], [9, 3]]);
  assert.deepEqual(checkPath(floor, [9, 6], [1, 6]), [[7, 7], [3, 7], [1, 6]]);
});

test("overlapping furniture permits a tap near its inside corner", () => {
  const corner = createFloor(room, [[2, 1, 6, 8], [4, 4, 9, 7]]);
  assert.deepEqual(corner.route([8, 2], [5.9, 4.1]), [[6, 4]]);
  checkPath(corner, [1, 3], [9.5, 6]);
});

test("no shortcuts behind a shelf flush with a wall", () => {
  const shelf = createFloor(room, [[4, 0, 6, 8]]);
  assert.deepEqual(checkPath(shelf, [2, 1], [8, 1]), [[4, 8], [6, 8], [8, 1]]);
  assert.deepEqual(createFloor(room, [[4, 0, 6, 10]]).route([2, 1], [8, 1]), []);
});

test("every studio station is reachable from the entrance and every other station", () => {
  const studio = createFloor(bounds, furniture);
  const stops = stations.map(station => station.stop);
  for (const from of [start, ...stops]) {
    assert.ok(studio.walkable(...from));
    for (const to of stops) {
      if (from !== to) checkPath(studio, from, to);
    }
  }
});
