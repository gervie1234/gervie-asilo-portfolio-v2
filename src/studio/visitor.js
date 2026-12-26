import {
  BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, Group, Mesh,
  MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ink = 0x151621;
const charcoal = 0x272a36;
const slate = 0x40445a;
const lime = 0xccfa45;
const ivory = 0xfff4db;
const skin = 0xd99160;
const tau = Math.PI * 2;

export function createVisitor() {
  const group = new Group();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const pieces = [];
  const color = new Color();

  function add(geometry, tint, x, y, z, roll = 0) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    if (roll) geo.rotateZ(roll);
    geo.translate(x, y, z);
    color.setHex(tint);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    pieces.push(geo);
  }

  function box(tint, x, y, z, w, h, d, r, roll, segments = 1) {
    add(new RoundedBoxGeometry(w, h, d, segments, r), tint, x, y, z, roll);
  }

  function oval(tint, x, y, z, rx, ry, rz, roll) {
    add(new SphereGeometry(1, 16, 10).scale(rx, ry, rz), tint, x, y, z, roll);
  }

  function tube(tint, radius, points) {
    const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
    add(new TubeGeometry(path, points.length * 3, radius, 8), tint, 0, 0, 0);
  }

  function joint(parent, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(mergeGeometries(pieces), material);
    pieces.length = 0;
    mesh.castShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  box(charcoal, 0, 0.207, 0, 0.437, 0.5, 0.351, 0.116, 0, 2);
  box(ink, 0, 0.016, 0, 0.401, 0.092, 0.306, 0.044);
  box(0x303341, 0, 0.113, 0.156, 0.28, 0.134, 0.07, 0.034);
  oval(skin, 0, 0.45, 0, 0.115, 0.127, 0.11);
  oval(0x36394b, 0, 0.405, -0.077, 0.252, 0.101, 0.217);
  oval(ink, 0, 0.43, -0.02, 0.202, 0.057, 0.194);
  for (const side of [-1, 1]) {
    tube(ink, 0.029, [
      [side * 0.145, 0.22, -0.224], [side * 0.176, 0.42, -0.112],
      [side * 0.17, 0.438, 0.073], [side * 0.16, 0.323, 0.155],
      [side * 0.19, 0.162, 0.115], [side * 0.206, 0.091, -0.15]
    ]);
    box(lime, side * 0.163, 0.302, 0.18, 0.049, 0.026, 0.02, 0.006);
    box(ivory, side * 0.039, 0.314, 0.183, 0.012, 0.14, 0.012, 0.005, side * 0.115);
    box(lime, side * 0.047, 0.247, 0.183, 0.017, 0.032, 0.017, 0.006);
  }

  box(ink, 0, 0.191, -0.231, 0.371, 0.387, 0.209, 0.074, 0, 2);
  box(slate, 0, 0.199, -0.254, 0.351, 0.362, 0.188, 0.07, 0, 2);
  box(ink, 0, 0.124, -0.344, 0.303, 0.169, 0.087, 0.038);
  box(lime, 0, 0.127, -0.356, 0.296, 0.143, 0.079, 0.036);
  box(ink, 0, 0.149, -0.396, 0.229, 0.011, 0.006, 0.003);
  box(ink, -0.089, 0.131, -0.402, 0.017, 0.041, 0.009, 0.004, -0.185);
  box(ink, 0, 0.271, -0.347, 0.134, 0.076, 0.017, 0.008);
  for (const side of [-1, 1]) {
    tube(ivory, 0.007, [
      [side * 0.027, 0.29, -0.358], [side * 0.048, 0.271, -0.358],
      [side * 0.027, 0.252, -0.358]
    ]);
  }
  box(lime, 0, 0.271, -0.358, 0.011, 0.05, 0.012, 0.004, 0.32);
  const body = joint(group);

  box(skin, 0, -0.016, 0.014, 0.575, 0.512, 0.514, 0.19, 0, 4);
  for (const side of [-1, 1]) {
    oval(ink, side * 0.117, 0.047, 0.265, 0.045, 0.01, 0.011, -side * 0.075);
    oval(0xe68460, side * 0.16, -0.087, 0.256, 0.041, 0.02, 0.01);
  }
  oval(0xeaa170, 0, -0.075, 0.274, 0.029, 0.021, 0.021);
  tube(0x703a30, 0.007, [
    [-0.044, -0.128, 0.267], [-0.023, -0.143, 0.265], [0, -0.147, 0.264],
    [0.023, -0.143, 0.265], [0.044, -0.128, 0.267]
  ]);

  box(ink, 0, 0.047, -0.084, 0.603, 0.494, 0.431, 0.179, 0, 3);
  box(ink, 0, 0.179, -0.007, 0.62, 0.299, 0.538, 0.146, 0, 3);
  oval(0x20212c, -0.097, 0.194, 0.196, 0.237, 0.11, 0.133, 0.47);
  oval(0x242531, 0.034, 0.251, 0.149, 0.224, 0.116, 0.162, 0.28);
  oval(ink, 0.211, 0.167, 0.162, 0.139, 0.097, 0.127, -0.65);
  oval(0x20212c, 0.089, 0.225, -0.132, 0.219, 0.112, 0.161, -0.34);
  oval(0x1b1d28, -0.145, 0.175, -0.143, 0.172, 0.117, 0.15, 0.68);

  function band(radius, y) {
    return Array.from({ length: 13 }, (_, i) => {
      const angle = i * Math.PI / 12;
      return [radius * Math.cos(angle), y * Math.sin(angle), -0.024];
    });
  }
  tube(charcoal, 0.045, band(0.343, 0.358));
  tube(lime, 0.016, band(0.376, 0.391));
  for (const side of [-1, 1]) {
    for (const [tint, x, radius, width] of [
      [ink, 0.307, 0.127, 0.071], [slate, 0.356, 0.116, 0.051],
      [lime, 0.387, 0.097, 0.019], [ink, 0.401, 0.078, 0.018]
    ]) {
      add(new CylinderGeometry(radius, radius, width, 24), tint, side * x, -0.022, -0.01, Math.PI / 2);
    }
    box(lime, side * 0.412, -0.022, -0.01, 0.009, 0.063, 0.015, 0.004);
  }
  const head = joint(body, 0, 0.73, 0.02);
  for (const side of [-1, 1]) {
    oval(0x180f13, side * 0.117, 0, 0.27, 0.023, 0.036, 0.012);
    oval(ivory, side * 0.117 - 0.005, 0.012, 0.281, 0.006, 0.007, 0.004);
  }
  const eyes = joint(head, 0, -0.029, 0);

  const limbs = [-1, 1].map(side => {
    box(charcoal, 0, -0.136, 0, 0.171, 0.36, 0.187, 0.084, 0, 2);
    box(ink, 0, -0.289, 0.004, 0.148, 0.076, 0.155, 0.038);
    oval(skin, 0, -0.35, 0.012, 0.067, 0.077, 0.067);
    oval(skin, -side * 0.039, -0.346, 0.061, 0.033, 0.039, 0.034);
    const arm = joint(body, side * 0.222, 0.357, 0);
    arm.rotation.z = side * 0.13;

    box(0x35394b, 0, 0, 0, 0.19, 0.345, 0.188, 0.091, 0, 2);
    const thigh = joint(group);
    box(0x35394b, 0, 0.019, 0, 0.18, 0.305, 0.184, 0.087, 0, 2);
    box(ink, 0, -0.086, 0, 0.181, 0.089, 0.183, 0.031);
    const calf = joint(group);

    box(ivory, 0, 0.031, 0.042, 0.215, 0.062, 0.329, 0.03, 0, 2);
    box(0xc6bea9, 0, 0.081, 0.033, 0.207, 0.102, 0.304, 0.05, 0, 2);
    box(ivory, 0, 0.087, 0.138, 0.202, 0.075, 0.122, 0.037);
    box(ink, 0, 0.124, 0.034, 0.144, 0.069, 0.137, 0.034);
    box(lime, 0, 0.108, -0.117, 0.085, 0.078, 0.021, 0.01);
    box(lime, side * 0.101, 0.09, 0.019, 0.012, 0.03, 0.114, 0.006);
    for (const z of [0.074, 0.108]) {
      box(ivory, 0, 0.158 - (z - 0.074) * 0.49, z, 0.111, 0.015, 0.014, 0.007);
    }
    const shoe = joint(group);
    return { arm, thigh, calf, shoe, side };
  });

  function segment(bone, x, y1, z1, y2, z2) {
    bone.position.set(x, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    bone.rotation.x = Math.atan2(z1 - z2, y1 - y2);
  }

  function update(strideDistance, movingAmount, timeSeconds, reducedMotion) {
    const stride = 1.08;
    const cycle = (strideDistance / stride) % 1;
    const phase = cycle * tau;
    const motion = reducedMotion ? 0 : 1;
    const breath = Math.sin(timeSeconds * 2.1) * (1 - movingAmount) * motion;
    const bounce = Math.cos(phase * 2);
    body.position.x = Math.sin(phase) * 0.019 * movingAmount * motion;
    body.position.y = 0.521 + 0.004 * breath - (0.024 + 0.018 * bounce) * movingAmount * motion;
    body.rotation.y = -0.092 * Math.cos(phase) * movingAmount * motion;
    head.rotation.y = -body.rotation.y + Math.sin(timeSeconds * 0.84) * 0.104 * (1 - movingAmount) * motion;
    head.rotation.z = 0.028 * breath;
    head.rotation.x = 0.031 * bounce * movingAmount * motion;
    eyes.scale.y = reducedMotion ? 1 : Math.min(1, 0.08 + Math.abs(timeSeconds % 4.1 - 3.8) * 15);

    for (let i = 0; i < limbs.length; i++) {
      const { arm, thigh, calf, shoe, side } = limbs[i];
      const x = side * 0.122;
      const step = (cycle + i * 0.5) % 1;
      const swing = Math.max(0, step * 2 - 1);
      const sweep = Math.sin(tau * swing);
      const forward = step < 0.5 ? 0.25 - step : (swing - 0.5 - sweep / Math.PI) * 0.5;
      const pitch = (sweep > 0 ? 0.31 : 0.19) * sweep * movingAmount * motion;
      const lift = Math.sin(Math.PI * swing) ** 2 * 0.093 * movingAmount;
      const sole = lift + Math.sin(pitch) * (pitch > 0 ? 0.207 : -0.123);
      shoe.rotation.x = pitch;
      shoe.position.set(x, sole, forward * stride * movingAmount);
      arm.rotation.x = Math.cos(step * tau) * 0.54 * movingAmount - 0.032;

      const ankleY = sole + 0.109 * Math.cos(pitch);
      const ankleZ = shoe.position.z + 0.109 * Math.sin(pitch);
      const height = body.position.y - ankleY;
      const reach = Math.hypot(height, ankleZ);
      const bend = Math.sqrt(Math.max(0, 0.211 ** 2 - reach ** 2 / 4)) / reach;
      const kneeY = (body.position.y + ankleY) * 0.5 + ankleZ * bend;
      const kneeZ = ankleZ * 0.5 + height * bend;
      segment(thigh, x, body.position.y, 0, kneeY, kneeZ);
      segment(calf, x, kneeY, kneeZ, ankleY, ankleZ);
    }
  }

  update(0, 0, 0, false);
  return { group, update };
}
