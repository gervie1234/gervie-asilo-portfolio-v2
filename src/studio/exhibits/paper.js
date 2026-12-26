import {
  BoxGeometry, BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry,
  ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ink = 0x19252d;
const teal = 0x19716f;
const lime = 0xd6ff64;
const silver = 0xd8e1de;
const paper = 0xfbf2dc;
const quarterTurn = Math.PI / 2;

// Keep ornament widths consistent across changing page aspect ratios.
export function createPaper(kind, width, height) {
  const unit = Math.min(width, height) / 320;
  const w = width / unit, h = height / unit;
  const left = -w / 2, right = w / 2, top = h / 2, bottom = -h / 2;
  const group = new Group();
  group.name = kind;
  const matte = [], metal = [];
  const color = new Color();

  function add(geometry, tint, x, y, z, batch = matte) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.translate(x, y, z);
    color.setHex(tint);
    const colors = new Float32Array(part.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    part.setAttribute("color", new BufferAttribute(colors, 3));
    batch.push(part);
  }

  function block(tint, x, y, z, sx, sy, sz, bevel = 0, roll = 0, batch) {
    const part = bevel ? new RoundedBoxGeometry(sx, sy, sz, 2, bevel) : new BoxGeometry(sx, sy, sz);
    if (roll) part.rotateZ(roll);
    add(part, tint, x, y, z, batch);
  }

  function disk(tint, x, y, z, radius, depth, batch) {
    add(new CylinderGeometry(radius, radius, depth, 24).rotateX(quarterTurn), tint, x, y, z, batch);
  }

  function cutout(tint, z, depth, points) {
    const shape = new Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    add(new ExtrudeGeometry(shape, { depth, bevelEnabled: false }), tint, 0, 0, z);
  }

  function badge() {
    block(ink, 0, 4, -14, w + 34, h + 46, 15, 7);
    block(teal, 0, 4, -8, w + 32, h + 44, 13, 6);
    block(0x123e48, 0, 0, -5, w + 15, h + 15, 7, 3);
    for (const side of [-1, 1]) {
      const x = side * (right - 19);
      block(0x12454a, x, top + 15, -1.5, 42, 3, 1);
      block(lime, x, top + 15, -.8, 35, 1.5, 1);
      block(ink, side * (right + 14), bottom + 30, -6, 6, 39, 11, 3);
      for (let i = 0; i < 6; i++) {
        block(0x43606a, side * (right + 14), bottom + 17 + i * 5, 0, 5, 2, 2);
      }
    }
    // Two halves of the folded fabric strap, caught behind a metal swivel.
    for (const side of [-1, 1]) {
      const x = 19 * side, y = top + 46, angle = -.62 * side;
      block(ink, x, y, -9, 19, 30, 4, 1.8, angle);
      for (const edge of [-1, 1]) {
        block(lime, x + 5.8 * edge, y - 4.1 * edge * side, -6.8, 1.5, 28, 1, 0, angle);
      }
      for (let i = -4; i <= 4; i++) {
        block(0x50656c, x + 1.7 * i * side, y + 2.4 * i, -6.6, 9, .8, 1, 0, angle + .21);
      }
    }
    const loop = new CatmullRomCurve3([
      [-12, 43, -5], [12, 43, -5], [14, 38, -5], [6, 29, 0],
      [0, 28, 1], [-6, 29, 0], [-14, 38, -5],
    ].map(([x, y, z]) => new Vector3(x, top + y, z)), true);
    add(new TubeGeometry(loop, 42, 2.6, 9, true), silver, 0, 0, 0, metal);
    block(ink, 0, top + 15, 0, 44, 18, 7, 3);
    block(0x77888d, 0, top + 20, 4, 23, 24, 6, 2, 0, metal);
    block(silver, 0, top + 16, 7, 34, 13, 4, 2, 0, metal);
    add(new CylinderGeometry(3, 3, 37, 16).rotateZ(quarterTurn), silver, 0, top + 24, 8, metal);
    for (const x of [-10, 10]) disk(ink, x, top + 16, 9, 1.9, 1.3);
    for (let i = -2; i <= 2; i++) block(lime, i * 7, bottom - 11, -1, 3, 6, 1.4, 0, -.4);
  }

  function notebook() {
    block(0x682f1f, -3, 0, -16, w + 36, h + 28, 10, 4.8);
    block(0xc46333, -3, 0, -12, w + 35, h + 26, 7, 3);
    block(0x42312c, left - 16, 0, -10, 13, h + 24, 12, 5.5);
    for (let i = 0; i < 4; i++) {
      block([0xd6af78, 0xfae7bc, 0xddc298, 0xf2d8a5][i], -2, 0, -9 + i * 1.9,
        w + 26 - i * 1.5, h + 20 - i * 2, 2, .75);
    }
    const rings = Math.max(6, Math.round(h / 42));
    for (let i = 0; i < rings; i++) {
      const y = top - (i + .5) * h / rings;
      disk(0x83573e, left - 8, y, -1.2, 4.6, 1);
      disk(ink, left - 8, y, -.6, 3.5, .7);
      const wire = new TorusGeometry(10, 1.85, 10, 32).scale(1, 1.46, 1).rotateX(quarterTurn);
      add(wire, silver, left - 18, y, -7, metal);
    }
    const x = right + 20;
    const length = Math.min(h * .74, 320);
    const end = length / 2;
    add(new CylinderGeometry(6.5, 6.5, length, 6), 0xffae2d, x, 0, -6);
    add(new CylinderGeometry(6.5, 1.7, 17, 6), 0xf8d49b, x, -end - 8.5, -6);
    add(new CylinderGeometry(1.7, 0, 6, 6), ink, x, -end - 20, -6);
    add(new CylinderGeometry(6.4, 6.4, 14, 16), 0xee7568, x, end + 7, -6);
    add(new CylinderGeometry(7, 7, 12, 16), silver, x, end, -6, metal);
    for (const i of [-4, 4]) add(new CylinderGeometry(7.4, 7.4, 1.5, 16), 0x778284, x, end + i, -6, metal);
    for (const y of [-end * .64, end * .64]) {
      block(teal, x - 3, y, -7, 25, 16, 20, 4);
      block(0x57ad91, x - 3, y, 3, 19, 2, 1);
    }
    const tab = right - 37;
    cutout(teal, -8, 1.4, [
      [tab - 11, bottom], [tab + 11, bottom], [tab + 11, bottom - 39],
      [tab, bottom - 31], [tab - 11, bottom - 39],
    ]);
  }

  function envelope() {
    const edge = right + 26, base = bottom - 59, shoulder = h * .07;
    block(0xab4924, 0, (shoulder + base) / 2, -13, 2 * edge, shoulder - base, 7, 3);
    cutout(0xe56b28, -13, 4, [
      [-edge, shoulder - 2], [0, top + 49], [edge, shoulder - 2],
    ]);
    cutout(0xffba58, -9, 2, [
      [-edge + 11, shoulder - 6], [0, top + 35], [edge - 11, shoulder - 6],
    ]);
    block(0xe8c690, 0, 2, -5, w + 16, h + 24, 4, 1.5);
    block(paper, 0, top + 8, -2, w + 15, 11, 2);
    const count = Math.floor(w / 22);
    for (let i = 0; i < count; i++) {
      block(i % 2 ? teal : 0xec5433, (i - (count - 1) / 2) * 22, top + 8, -.9, 10, 6, 1, 0, -.35);
    }
    for (const side of [-1, 1]) {
      const outside = side * edge, inside = side * (right + 7);
      cutout(0xf68334, -4, 3, [
        [outside, shoulder], [inside, shoulder - 16], [inside, bottom - 7],
        [0, bottom - 34], [outside, base],
      ]);
    }
    cutout(0xbd4a23, -.7, 1.2, [[-edge, base], [0, bottom - 3], [edge, base]]);
    cutout(0xff943d, .6, 2.2, [[-edge, base], [0, bottom - 7], [edge, base]]);
    const y = bottom - 31;
    disk(0xac3024, 0, y, 4, 20, 4);
    disk(0xde4231, 0, y, 6, 18.5, 3);
    add(new TorusGeometry(15, 1.2, 7, 32), 0xff7350, 0, y, 7.6);
    cutout(0xffcd83, 7.5, 1, [[-10, y + 1], [10, y + 8], [-3, y - 2]]);
    cutout(0xffcd83, 7.5, 1, [[-1, y - 4], [10, y + 8], [5, y - 9]]);
  }

  if (kind === "profile") badge();
  else if (kind === "experience") notebook();
  else if (kind === "contact") envelope();
  else throw new RangeError("Unknown stationery exhibit");

  const sheet = new Mesh(new BoxGeometry(width + 10 * unit, height + 8 * unit, 1.5 * unit),
    new MeshBasicMaterial({ color: paper }));
  sheet.position.z = -1 - .75 * unit;
  group.add(sheet);
  for (const batch of [matte, metal]) {
    if (!batch.length) continue;
    const surface = new MeshStandardMaterial({
      vertexColors: true,
      roughness: batch === metal ? .29 : .68,
      metalness: batch === metal ? .36 : 0,
    });
    const mesh = new Mesh(mergeGeometries(batch), surface);
    mesh.scale.setScalar(unit);
    group.add(mesh);
  }
  return group;
}
