import {
  DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, OrthographicCamera,
  PCFSoftShadowMap, Plane, PlaneGeometry, PointLight, Raycaster, RingGeometry, Scene, Vector2,
  Vector3, WebGLRenderer, MathUtils,
} from "three";
import { bounds, furniture, start, stations } from "./layout";
import { createFloor } from "./paths";
import { buildRoom } from "./room";
import { shadow, texture } from "./surfaces";
import { createVisitor } from "./visitor";

const diagonal = Math.SQRT1_2;
const walkKeys = ["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"];
const floor = createFloor(bounds, furniture);
const zoomLevels = [1, 1.55, 2.25];

function horizontal(geometry, material) {
  const mesh = new Mesh(geometry, new MeshBasicMaterial(material));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createStudio(stage, ui) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,80);
  const light = new DirectionalLight(0xffe5c1, 2.32);
  light.position.set(5,11,6);
  light.castShadow = true;
  light.shadow.mapSize.set(2048,2048);
  Object.assign(light.shadow.camera, { left:-9, right:9, top:9, bottom:-9, near:.5, far:34 });
  light.shadow.normalBias = .018;
  light.shadow.bias = -.00028;
  const lamp = new PointLight(0xffaf49, 8, 4.6);
  lamp.position.set(-5.45,2.18,4.61);
  const sunset = new PointLight(0xff9d47, 16, 6);
  sunset.position.set(-2.82,3.15,-4.11);
  scene.add(light, lamp, sunset, new HemisphereLight(0xfff5ff,0xfcaece,1.48));
  const picks = buildRoom(scene);
  const visitor = createVisitor();
  const player = visitor.group;
  player.scale.setScalar(1.12);
  const spot = stations.find(item => item.id === ui.initial);
  const [x,z] = spot?.stop || start;
  player.position.set(x,.018,z);
  player.rotation.y = spot?.yaw ?? .51;
  // Only furniture is baked into the shadow map. The visitor carries a contact shadow.
  player.traverse(obj => { obj.castShadow = false; });
  const feet = horizontal(new PlaneGeometry(1.33,1.04), {map:texture(128,128,shadow), transparent:true, depthWrite:false});
  const goal = horizontal(new RingGeometry(.235,.296,36), {color:0xd6ff64});
  goal.visible = false;
  scene.add(player,feet,goal);
  stage.appendChild(canvas);
  const pins = stations.map(item => ({
    item, point:new Vector3(...item.pin), element:stage.querySelector(`[data-pin="${item.id}"]`),
  }));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prints = picks.filter(mesh => mesh.userData.print).map(mesh => {
    const {width:w, height:h} = mesh.geometry.parameters;
    const element = stage.querySelector(`[data-print="${mesh.userData.print}"]`);
    return {
      element,
      corners: [[-w,h], [w,h], [-w,-h]].map(([x,y]) => mesh.localToWorld(new Vector3(x/2,y/2,0))),
      pixels: [new Vector3(),new Vector3(),new Vector3()],
    };
  });
  const control = new AbortController();
  const listener = { signal: control.signal };
  const held = new Set();
  const joystick = new Vector2();
  const pointer = new Vector2();
  const ray = new Raycaster();
  const plane = new Plane(new Vector3(0,1,0),0);
  const hit = new Vector3();
  const anchor = new Vector3();
  const center = new Vector3(0,1.91,0);
  const projected = new Vector3();
  const offset = new Vector3(16,12.25,16);
  let width, height, zoom = 1, factor = 1;
  let route = [], target = null, nearby = null;
  let step = 0, lastTime = 0, frame = 0, finished = false;
  let dolly = 0, focusPoint = new Vector3(), focusAmount = 0;

  function project() {
    const follow = Math.min(1, (factor - 1) * 1.7);
    anchor.copy(center);
    anchor.x = player.position.x * follow;
    anchor.z = player.position.z * follow;
    anchor.y -= .65 * follow;
    anchor.lerp(focusPoint, focusAmount);
    camera.position.copy(anchor).add(offset);
    camera.lookAt(anchor);
    camera.zoom = MathUtils.lerp(factor, width < 660 ? 3.1 : 2.75, focusAmount);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Under orthographic projection the three corners give the exact CSS image transform.
    for (const { element, corners, pixels } of prints) {
      for (let i=0; i<3; i++) {
        const p = pixels[i].copy(corners[i]).project(camera);
        p.x = (1 + p.x) * width / 2;
        p.y = (1 - p.y) * height / 2;
      }
      const [a,b,c] = pixels;
      element.style.transform = `matrix(${(b.x-a.x)/512},${(b.y-a.y)/512},${(c.x-a.x)/512},${(c.y-a.y)/512},${a.x},${a.y})`;
    }
    for (const pin of pins) {
      projected.copy(pin.point).project(camera);
      const px = (1+projected.x)*width*.5;
      const py = (1-projected.y)*height*.5;
      const mobile = width <= 660 && height > 600;
      const edge = mobile ? 58 : height <= 540 || width <= 660 ? 23 : 69;
      const left = MathUtils.clamp(px,edge,width-edge);
      const top = Math.max(width > 660 ? 56 : 106, py - (mobile ? 5 : 12));
      const offscreen = px < 0 || px > width || top >= height-15 ||
        (factor > 1.01 && (py < 112 || py > height-56));
      pin.element.style.visibility = offscreen ? "hidden" : "";
      pin.element.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translate(-50%, -100%)`;
    }
  }

  function resize() {
    width = Math.max(1,stage.clientWidth);
    height = Math.max(1,stage.clientHeight);
    const portrait = width <= 660 && height > 600;
    offset.y = portrait ? 23 : 12.25;
    const scale = portrait ? Math.min(width/17.2,(height-160)/16.2) : Math.min(width/17.9,height/13.92);
    camera.right = width/scale/2;
    camera.left = -camera.right;
    camera.top = height/scale/2;
    camera.bottom = -camera.top;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3500000 / (width*height))));
    renderer.setSize(width,height,false);
    project();
    draw();
  }

  function draw() {
    feet.position.set(player.position.x,.016,player.position.z);
    renderer.render(scene,camera);
  }

  function schedule() {
    if (!frame && !finished && !ui.blocked() && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function nearbyStation() {
    const {x,z} = player.position;
    const closest = stations.find(item => Math.hypot(x-item.stop[0],z-item.stop[1]) < 1.32) || null;
    if (closest !== nearby) {
      nearby = closest;
      ui.near(nearby);
    }
  }

  function cancel() {
    if (target) ui.target(null);
    route = [];
    target = null;
    goal.visible = false;
    schedule();
  }

  function walk(point, item=null) {
    if (ui.blocked()) return;
    route = floor.route([player.position.x,player.position.z],point);
    target = item;
    ui.target(item);
    goal.visible = Boolean(route.length);
    if (route.length) {
      const [x,z] = route.at(-1);
      goal.position.set(x,.023,z);
    }
    schedule();
  }

  function tick(now) {
    frame = 0;
    if (finished || ui.blocked() || document.hidden) return;
    const dt = lastTime ? Math.min(.1,(now-lastTime)/1000) : .016;
    lastTime = now;
    const {x,z} = player.position;
    const right = joystick.x + Number(held.has("d") || held.has("arrowright")) - Number(held.has("a") || held.has("arrowleft"));
    const down = joystick.y + Number(held.has("s") || held.has("arrowdown")) - Number(held.has("w") || held.has("arrowup"));
    const strength = Math.hypot(right,down);
    let nextX = x, nextZ = z;
    if (strength > .1) {
      if (route.length || target) cancel();
      const speed = 2.74 * dt * diagonal / Math.max(1,strength);
      [nextX,nextZ] = floor.slide(x,z,(down+right)*speed,(down-right)*speed);
    } else if (route.length) {
      const [tx,tz] = route[0];
      const distance = Math.hypot(tx-x,tz-z);
      const pace = 3.45 * dt;
      if (pace >= distance || reduced.matches) {
        [nextX,nextZ] = reduced.matches ? route.at(-1) : route[0];
        if (reduced.matches) route.length = 0;
        else route.shift();
      } else {
        nextX += (tx-x)*pace/distance;
        nextZ += (tz-z)*pace/distance;
      }
    }
    const changed = Math.hypot(nextX-x,nextZ-z);
    const walking = strength > .1 || route.length > 0;
    if (changed > .0001) {
      player.rotation.y = Math.atan2(nextX-x,nextZ-z);
      player.position.set(nextX,.018,nextZ);
      step += changed;
      nearbyStation();
    }
    const arrived = !walking && target;
    if (arrived) player.rotation.y = arrived.yaw;
    visitor.update(step, walking && changed > 0 ? 1 : 0, now*.001, reduced.matches);
    const zoomTarget = zoomLevels[zoom-1];
    const zooming = Math.abs(factor-zoomTarget) > .001;
    if (factor !== zoomTarget || (changed && factor > 1)) {
      factor = reduced.matches || !zooming ? zoomTarget : MathUtils.damp(factor,zoomTarget,17,dt);
      project();
    }
    if (!walking) goal.visible = false;
    draw();
    if (arrived) {
      target = null;
      ui.target(null);
      ui.inspect(arrived.id);
    }
    if (walking || zooming) schedule();
    else lastTime = 0;
  }

  function setZoom(direction) {
    zoom = direction ? MathUtils.clamp(zoom+direction,1,3) : 1;
    ui.zoom(zoom);
    schedule();
  }
  function resetInput() {
    held.clear();
    joystick.set(0,0);
    lastTime = 0;
    schedule();
  }
  function focus(id) {
    resetInput();
    if (id) {
      cancelAnimationFrame(frame);
      frame = 0;
      route = [];
      target = null;
      goal.visible = false;
      ui.target(null);
    }
    const station = stations.find(item => item.id === (id === "stack" || id === "impact" ? "projects" : id));
    const from = focusAmount;
    const dest = station ? 1 : 0;
    const began = performance.now();
    const origin = focusPoint.clone();
    const end = station ? new Vector3(...station.pin) : origin;
    if (station) end.y -= 1.1;
    cancelAnimationFrame(dolly);
    function moveCamera(now) {
      const t = reduced.matches ? 1 : MathUtils.clamp((now-began)/430,0,1);
      const amount = t*t*(3-2*t);
      focusPoint.lerpVectors(origin,end,from === 0 ? 1 : amount);
      focusAmount = MathUtils.lerp(from,dest,amount);
      project();
      draw();
      if (t < 1) dolly = requestAnimationFrame(moveCamera);
    }
    if (from || dest) moveCamera(began);
  }
  window.addEventListener("blur",resetInput,listener);
  document.addEventListener("visibilitychange",resetInput,listener);
  window.addEventListener("keydown",event => {
    if (ui.blocked() || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (walkKeys.includes(key)) {
      event.preventDefault();
      held.add(key);
      schedule();
    } else if (key === "escape") cancel();
    else if (key === "e" && nearby && !event.repeat) ui.inspect(nearby.id);
  },listener);
  window.addEventListener("keyup",event => held.delete(event.key.toLowerCase()),listener);

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,camera);
    const picked = ray.intersectObjects(picks,false)[0]?.object.userData.station;
    return picked && stations.find(item => item.id === picked);
  }
  canvas.addEventListener("click",event => {
    const item = pick(event);
    if (item) walk(item.stop,item);
    else if (ray.ray.intersectPlane(plane,hit) && Math.abs(hit.x)<6.5 && Math.abs(hit.z)<5.5) walk([hit.x,hit.z]);
  },listener);
  canvas.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse") canvas.style.cursor = pick(event) ? "pointer" : "crosshair";
  },listener);
  canvas.addEventListener("webglcontextlost",ui.fail,listener);
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  nearbyStation();
  resize();

  return {
    visit(item) { walk(item.stop,item); },
    steer(x,y) { joystick.set(x,y); schedule(); },
    reveal() { if (zoom !== 1) setZoom(0); },
    zoom: setZoom, cancel, focus,
    dispose() {
      finished = true;
      observer.disconnect();
      control.abort();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(dolly);
      const materials = new Set();
      scene.traverse(child => {
        child.geometry?.dispose();
        if (child.material) materials.add(child.material);
      });
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      light.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
