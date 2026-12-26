import {
  BoxGeometry, BufferAttribute, Color, CylinderGeometry, Group, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ink = 0x181922, black = 0x0a0d12, graphite = 0x393c48, steel = 0x777e8b;
const lime = 0xd6ff64, ivory = 0xffebc6, mint = 0x57e0bc;
const honey = 0xffb437, orange = 0xf76828, red = 0xe43a30;
const front = Math.PI / 2;

// Build in local units, then bake the pitched controls and trim into two batches.
function parts() {
  const solid = [], lit = [];
  const tint = new Color();
  let transform = null;

  function add(shape, color, x, y, z, luminous = false) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.translate(x, y, z);
    if (transform) geometry.applyMatrix4(transform);
    tint.setHex(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    (luminous ? lit : solid).push(geometry);
  }

  function box(color, x, y, z, w, h, d, bevel = 0, roll = 0, luminous = false) {
    const geometry = bevel
      ? new RoundedBoxGeometry(w, h, d, bevel >= 6 ? 3 : 1, bevel)
      : new BoxGeometry(w, h, d);
    if (roll) geometry.rotateZ(roll);
    add(geometry, color, x, y, z, luminous);
  }

  function disk(color, x, y, z, radius, depth, pitch = 0, luminous = false) {
    const geometry = new CylinderGeometry(radius, radius, depth, radius > 7 ? 24 : 12);
    add(geometry.rotateX(pitch), color, x, y, z, luminous);
  }

  function deck(y, z, pitch, build) {
    transform = new Matrix4().makeRotationX(pitch).setPosition(0, y, z);
    build();
    transform = null;
  }

  function finish(group, scale) {
    const shell = new Mesh(mergeGeometries(solid).scale(scale, scale, scale),
      new MeshStandardMaterial({ vertexColors: true, roughness: .59, metalness: .13 }));
    const lights = new Mesh(mergeGeometries(lit).scale(scale, scale, scale),
      new MeshBasicMaterial({ vertexColors: true }));
    group.add(shell, lights);
  }
  return { add, box, disk, deck, finish };
}

function monitor({ box, disk, deck }, w, h) {
  const x = w / 2, y = h / 2;
  box(ink, 0, -4, -31, w + 33, h + 44, 37, 13);
  box(steel, 0, -4, -18, w + 35, h + 44, 19, 8);
  box(graphite, 0, -4, -13, w + 34, h + 43, 18, 8);
  box(ink, 0, 0, -7, w + 14, h + 14, 8, 3);
  box(black, 0, 0, -5, w + 6, h + 6, 5, 2);
  const chin = -y - 15;
  disk(black, 0, y + 11, -3.8, 3.5, 1, front);
  disk(steel, -1, y + 12, -3, .8, 1, front);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      box(ink, side * (x - 36 - i * 5), chin, -4, 2.3, 7, 1, .48);
    }
    for (const dy of [-1, 1]) {
      box(0xb4bcbe, side * 10, chin + dy * 2, -3.5, 6.4, 2, 1.4, .5, side * dy * .68);
    }
    box(ink, side * (x + 17), -y + 32, -18, 3, 27, 7, 1.4);
  }
  box(0xb4bcbe, 0, chin, -3.5, 2, 13, 1.4, .55, -.35);
  box(black, x - 10, chin, -3.8, 17, 5.6, 1, .5);
  box(lime, x - 10, chin, -3, 12, 2.5, 1, .4, 0, true);

  box(graphite, 0, -y - 40, -28, 100, 43, 33, 6);
  box(steel, 0, -y - 42, -12, 86, 37, 7, 3);
  box(ink, 0, -y - 40, -8, 28, 20, 3, 1.5);
  box(graphite, 0, -y - 60, -18, 232, 13, 78, 6);
  box(steel, 0, -y - 61, 20, 219, 3, 3, 1);
  deck(-y - 84, 59, .46, () => {
    box(ink, 0, 0, 0, 344, 12, 90, 5);
    box(graphite, 0, 4, 0, 342, 9, 89, 4);
    box(black, 0, 8, 0, 334, 3, 81, 1.4);
    const rows = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
      [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1, 1],
      [1.25, 1.25, 1, 7, 1, 1, 1, 1, 1, 1],
    ];
    rows.forEach((row, r) => {
      let left = -165;
      row.forEach((size, k) => {
        const accent = (r === 0 && k === 0) || (r === 1 && k === row.length - 2)
          || (r === 3 && k >= row.length - 3) || (r === 2 && k === row.length - 2);
        const color = accent ? lime : size === 1 && r < 3 ? ivory : 0x69707b;
        const length = size * 20;
        box(color, left + length / 2, 14, r * 20 - 30, length - 2, 10, 17.5, 2.4);
        left += length;
      });
    });
    box(lime, 0, 0, 45, 40, 2, 1, 0, 0, true);
  });
}

function arcade({ add, box, disk, deck }, w, h) {
  const x = w / 2, y = h / 2;
  box(ink, 0, -24, -58, w + 63, h + 167, 106, 14);
  box(black, 0, 0, -8, w + 22, h + 22, 11, 5);
  for (const side of [-1, 1]) {
    box(honey, side * (x + 27), -23, -41, 30, h + 171, 116, 9);
    box(orange, side * (x + 26), -5, 16, 8, h + 88, 5, 2);
    for (const dy of [-1, 1]) {
      disk(ink, side * (x + 26), dy * (y - 6), 19, 4.4, 2, front);
      disk(steel, side * (x + 26), dy * (y - 6), 20, 2.2, 1, front);
    }
  }

  // Backlit marquee, pixel lettering and two rows of tungsten bulbs.
  const sign = y + 39;
  box(orange, 0, sign, -21, w + 101, 62, 108, 9);
  box(honey, 0, sign, 32, w + 84, 51, 9, 4);
  box(ink, 0, sign, 37, w + 72, 42, 6, 3);
  const letters = [
    "11110 10000 01110 10001",
    "10001 10000 10001 01010",
    "11110 10000 11111 00100",
    "10000 10000 10001 00100",
    "10000 11111 10001 00100",
  ];
  letters.forEach((line, row) => {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === "1") box(ivory, (i - 11) * 6, sign + (2 - row) * 6, 41, 6, 6, 2, 0, 0, true);
    }
  });
  for (const side of [-1, 1]) {
    [mint, honey, orange].forEach((color, index) => {
      box(color, side * (90 + 13 * index), sign, 41, 8, 27, 2, .9, -side * .42, true);
    });
    const count = Math.floor((x - 110) / 24);
    for (let i = 0; i < count; i++) {
      const px = side * (144 + (x - 126) * i / (count - 1));
      disk(0x885037, px, sign, 41, 6, 2, front);
      disk(0xffda7b, px, sign, 43, 4.2, 3, front, true);
    }
  }

  box(orange, 0, -y - 72, -8, w + 75, 90, 95, 9);
  deck(-y - 74, 43, .41, () => {
    box(red, 0, -6, 0, w + 98, 32, 115, 9);
    box(orange, 0, 4, 0, w + 100, 18, 116, 7);
    box(ink, 0, 13, 0, w + 80, 5, 95, 2.5);
    box(honey, 0, 0, 58, w + 70, 4, 2, 1);
    const stick = -.284 * w;
    disk(steel, stick, 17, 5, 30, 4);
    disk(black, stick, 20, 5, 26, 6);
    disk(steel, stick, 37, 5, 6, 34);
    add(new SphereGeometry(19, 24, 16), red, stick, 57, 5);
    for (let i = 0; i < 3; i++) {
      const px = .26 * w + (i - 1) * 62, pz = (1 - i) * 7;
      disk(black, px, 18, pz, 26, 6);
      disk(steel, px, 21, pz, 22, 4);
      disk([mint, honey, red][i], px, 26, pz, 19, 10);
    }
    for (const sx of [-1, 1]) {
      disk(steel, sx * (x + 19), 16, 0, 5, 2);
      box(ink, sx * (x + 19), 17, 0, 7, 1, 1.5);
    }
  });
}

export function createDevice(kind, width, height) {
  const device = new Group();
  const kit = parts();
  const scale = Math.min(width / 500, height / 400);
  const build = kind === "arcade" ? arcade : monitor;
  build(kit, width / scale, height / scale);
  kit.finish(device, scale);
  const screen = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: 0x121419 }));
  screen.position.z = -1;
  device.add(screen);
  return device;
}
