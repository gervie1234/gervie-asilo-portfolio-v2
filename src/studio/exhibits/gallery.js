import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function createFrame(width, height) {
  const group = new Group();
  const unit = Math.min(width, height) / 460;
  const w = width / unit, h = height / unit;
  const pieces = new Map();
  function part(color, geometry, x,y,z) {
    if (!pieces.has(color)) pieces.set(color, []);
    const shape = geometry.index ? geometry.toNonIndexed() : geometry;
    pieces.get(color).push(shape.translate(x,y,z));
  }
  function block(color,x,y,z,a,b,c,r=0) {
    part(color,r ? new RoundedBoxGeometry(a,b,c,1,r) : new BoxGeometry(a,b,c),x,y,z);
  }

  const walnut = 0x653824, oak = 0x9c5b36, dark = 0x2a1b19;
  const brass = 0xe3b265, light = 0xffe29c;
  block(dark,0,0,-20,w+78,h+78,30,5);
  block(walnut,0,0,-11,w+76,h+76,18,4);
  block(oak,0,0,-3,w+71,h+71,5,2);
  block(dark,0,0,-1,w+59,h+59,4,1);
  block(brass,0,0,1,w+56,h+56,2);
  block(walnut,0,0,2,w+52,h+52,2);
  block(0xfff1d8,0,0,3,w+48,h+48,2);
  block(0xc9a981,0,0,4,w+5,h+5,2);
  for (const x of [-w*.16,w*.16]) {
    block(brass,x,h/2+42,-17,10,28,10,2);
    block(brass,x,h/2+54,6,9,8,51,2);
    block(dark,x,h/2+54,31,12,10,9,2);
  }
  const bar = w*.51;
  part(brass,new CylinderGeometry(10,10,bar,20).rotateZ(Math.PI/2),0,h/2+50,38);
  for (const side of [-1,1]) {
    part(dark,new CylinderGeometry(10.6,10.6,5,20).rotateZ(Math.PI/2),side*bar/2,h/2+50,38);
  }
  block(light,0,h/2+41,40,bar-5,5,11,2);

  for (const [color, parts] of pieces) {
    const material = color === light || color === 0xfff1d8
      ? new MeshBasicMaterial({color})
      : new MeshStandardMaterial({color, roughness:.52, metalness:color === brass ? .24 : .03});
    group.add(new Mesh(mergeGeometries(parts), material));
  }
  group.scale.setScalar(unit);
  return group;
}
