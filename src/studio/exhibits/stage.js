import {
  DirectionalLight, Group, HemisphereLight, MathUtils, Matrix4, PerspectiveCamera,
  Scene, WebGLRenderer,
} from "three";
import { createDevice } from "./devices";
import { createPaper } from "./paper";
import { createFrame } from "./gallery";

const flipY = new Matrix4().makeScale(1,-1,1);
const { clamp, damp } = MathUtils;

function fit(kind, width, height) {
  const narrow = width < 640;
  const short = height < 360;
  switch (kind) {
    case "gallery": {
      const size = Math.min(height * .777, width * (narrow ? .718 : .55), 790);
      return [size, size, -size*.03];
    }
    case "arcade": {
      const h = Math.min(height * .59, 485, width * 1.1);
      const w = Math.min(width*.79, h * 1.44, 610);
      return [w,h,Math.min(h*.06,w*.048)];
    }
    case "monitor": {
      const h = Math.min(height * (narrow ? .77 : .655), 620, width * 1.54);
      const w = Math.min(width * .886, 1040, Math.max(short ? 525 : 780,h * 2));
      return [w,h,Math.min(h*.114,w*.09)];
    }
    case "profile": {
      const h = Math.min(570,height*.77);
      return [Math.min(width*.82, short ? 540 : 404),h,-Math.min(30,h*.058)];
    }
    default: {
      const h = Math.min(kind === "experience" ? 620 : 488, height * .81);
      return [Math.min(width*.79,kind === "experience" ? 586 : 514),h,kind === "contact" ? h*.026 : 0];
    }
  }
}

function clearProps(group) {
  group.traverse(obj => {
    obj.geometry?.dispose();
    obj.material?.dispose();
  });
  group.clear();
}

export function mountExhibit(stage, kind, onFail) {
  const gallery = kind === "gallery";
  const device = kind === "monitor" || kind === "arcade";
  const renderer = new WebGLRenderer({alpha:true,antialias:true});
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden","true");
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const key = new DirectionalLight(0xffebd4,2.43);
  key.position.set(4,8,9);
  const rim = new DirectionalLight(0xcddfff,1.43);
  rim.position.set(-6,4,-3);
  scene.add(key,rim,new HemisphereLight(0xfff9f4,0xfdd3c4,1.45));
  const holder = stage.querySelector(".exhibit-planes");
  const panels = Array.from(holder.children, element => {
    const group = new Group();
    scene.add(group);
    return {group, element, slot:Number(element.dataset.slot)};
  });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const cssMatrix = new Matrix4();
  let width, height, w, h, distance, rise;
  let x = 0, y = 0, tiltX = 0, tiltY = 0, started = performance.now();
  let last = started, frame, direction = 0, entering = true;
  const controller = new AbortController();
  const listener = {signal:controller.signal};

  function draw(now) {
    frame = 0;
    const dt = clamp((now-last)/1000,.01,.06);
    last = now;
    tiltX = motion.matches ? 0 : damp(tiltX,x,13,dt);
    tiltY = motion.matches ? 0 : damp(tiltY,y,13,dt);
    const t = motion.matches ? 1 : clamp((now-started)/(entering ? 530 : 425),0,1);
    const rest = Math.pow(1-t,3);
    for (const {group,element,slot} of panels) {
      const position = gallery ? slot + rest*direction : 0;
      const away = Math.min(1,Math.abs(position));
      const intro = entering ? rest : 0;
      const turn = device ? -.049 : kind === "contact" ? -.085 : .07;
      const spacing = w*.89 + Math.min(86, width * .044);
      const depth = away * .32 + intro * .28;
      const lean = gallery ? -clamp(position,-1,1) * .87 : turn + rest*direction*.24;
      group.position.set(position * spacing * (1+depth),rise - intro*h*.16,-distance*depth);
      group.rotation.set(
        (device ? .075 : .02) - tiltY * .047,
        lean + tiltX * (gallery ? .047 : .11) + intro * .37,
        device || gallery ? 0 : (kind === "profile" ? -.037 : .025) + rest*direction*.06
      );
      group.scale.setScalar(1 - away*.072);
      group.updateMatrixWorld();
      // Put readable, selectable DOM content on the exact same projected plane as the mesh.
      // The two Y flips convert both local and world coordinates to CSS axes.
      cssMatrix.copy(flipY).multiply(group.matrixWorld).multiply(flipY);
      element.style.transform = `translate(-50%,-50%) matrix3d(${cssMatrix.elements.join(",")})`;
      if (gallery) element.style.filter = `brightness(${1-away*.34})`;
    }
    renderer.render(scene,camera);
    if (!motion.matches && (t < 1 || Math.abs(x-tiltX)+Math.abs(y-tiltY) > .002)) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (width === stage.clientWidth && height === stage.clientHeight) return;
    width = Math.max(stage.clientWidth,1);
    height = Math.max(stage.clientHeight,1);
    distance = Math.max(width*.97,height*1.4,750);
    camera.position.z = distance;
    camera.near = distance * .25;
    camera.aspect = width/height;
    camera.fov = MathUtils.radToDeg(2*Math.atan(height/(2*distance)));
    camera.far = distance*3;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2,Math.sqrt(2900000/(width*height))));
    renderer.setSize(width,height,false);
    holder.style.perspective = distance+"px";
    [w,h,rise] = fit(kind,width,height);
    w = Math.round(w);
    h = Math.round(h);
    for (const { group,element } of panels) {
      element.style.width = w+"px";
      element.style.height = h+"px";
      clearProps(group);
      group.add(gallery ? createFrame(w,h) : device ? createDevice(kind,w,h) : createPaper(kind,w,h));
    }
    requestDraw();
  }
  function reset() { x = y = 0; requestDraw(); }
  stage.addEventListener("pointermove", event => {
    if (motion.matches || event.pointerType === "touch") return;
    const box = stage.getBoundingClientRect();
    x = clamp((event.clientX-box.left)/width*2-1,-1,1);
    y = clamp((event.clientY-box.top)/height*2-1,-1,1);
    requestDraw();
  },listener);
  stage.addEventListener("pointerleave",reset,listener);
  canvas.addEventListener("webglcontextlost",onFail,listener);
  motion.addEventListener("change",reset,listener);
  const observer = new ResizeObserver(resize);
  stage.prepend(canvas);
  function dispose() {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const { group,element } of panels) {
      clearProps(group);
      element.removeAttribute("style");
    }
    holder.style.perspective = "";
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  try {
    resize();
    observer.observe(stage);
  } catch(error) {
    dispose();
    throw error;
  }

  return {
    turn(step) {
      direction = Math.sign(step);
      started = performance.now();
      entering = false;
      requestDraw();
    },
    dispose,
  };
}
