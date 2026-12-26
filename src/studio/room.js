import {
  BoxGeometry, BufferAttribute, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { floorboards, poster, rug, screen, skyline, texture } from "./surfaces";

const ink = 0x20202d, graphite = 0x353342, oak = 0xc27842, darkOak = 0x753d2b;
const cream = 0xffedc6, orange = 0xf6672d, gold = 0xffb948, blue = 0x236668;
const lime = 0xd6ff64, red = 0xc83b32, mint = 0x58c6a5;
const half = Math.PI / 2;

export function buildRoom(scene) {
  const solids = new MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  const lit = new MeshBasicMaterial({ vertexColors: true });
  const batches = new Map();
  const picks = [];
  let parent = scene;
  let active;
  const tint = new Color();

  function part(id, x, z, yaw, build) {
    const previous = parent;
    const was = active;
    active = id || was;
    parent = new Group();
    previous.add(parent);
    parent.position.set(x,0,z);
    parent.rotation.y = yaw;
    parent.updateWorldMatrix(true,false);
    build();
    previous.remove(parent);
    parent = previous;
    active = was;
  }

  function geometry(shape, color, x,y,z, glowing = false) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.translate(x,y,z);
    geo.applyMatrix4(parent.matrixWorld);
    const colors = new Float32Array(geo.attributes.position.count*3);
    tint.setHex(color);
    for (let i = 0; i < colors.length; i+=3) tint.toArray(colors,i);
    geo.setAttribute("color",new BufferAttribute(colors,3));
    const key = (active || "room") + (glowing ? "-lit" : "");
    if (!batches.has(key)) batches.set(key, { parts: [], glowing, id: active });
    batches.get(key).parts.push(geo);
  }
  function box(color, x,y,z, w,h,d, bevel=0, glow=false, roll=0) {
    const geo = bevel ? new RoundedBoxGeometry(w,h,d,1,bevel) : new BoxGeometry(w,h,d);
    if (roll) geo.rotateZ(roll);
    geometry(geo,color,x,y,z,glow);
  }
  function pot(color,x,y,z,r,h,base=r,glow=false) {
    geometry(new CylinderGeometry(r,base,h,20),color,x,y,z,glow);
  }
  function ball(color,x,y,z,a,b=a,c=a,glow=false) {
    geometry(new SphereGeometry(1,12,8).scale(a,b,c),color,x,y,z,glow);
  }
  function rod(color,start,end,r) {
    const a = new Vector3(...start), b = new Vector3(...end);
    const mid = a.clone().lerp(b,.5);
    const segment = new CylinderGeometry(r,r,a.distanceTo(b),8);
    b.sub(a);
    segment.rotateX(half);
    segment.lookAt(b);
    geometry(segment,color,mid.x,mid.y,mid.z);
  }
  function image(map,x,y,z,w,h,flat=false,emissive=true,cutout=false) {
    const material = emissive ? new MeshBasicMaterial({ map }) : new MeshStandardMaterial({ map, alphaTest: cutout ? .5 : 0 });
    const plane = new Mesh(new PlaneGeometry(w,h),material);
    plane.position.set(x,y,z);
    if (flat) plane.rotation.x = -half;
    plane.applyMatrix4(parent.matrixWorld);
    plane.receiveShadow = !emissive;
    scene.add(plane);
    if (active) {
      plane.userData.station = active;
      picks.push(plane);
    }
    return plane;
  }

  function plant(x,y,z,s, color=cream) {
    pot(color,x,y+.24*s,z,.36*s,.48*s,.275*s);
    pot(color,x,y+.46*s,z,.38*s,.09*s);
    pot(0x4a3028,x,y+.51*s,z,.33*s,.02*s);
    for(let i=0; i<13; i++) {
      const angle = i*2.4;
      const size = s*(i%3===0 ? .66 : .53);
      const leaf = new SphereGeometry(1,8,6).scale(.16*s,size,.065*s);
      leaf.translate(0,size*.88,0);
      leaf.rotateX(.22+(i%5)*.23);
      leaf.rotateY(angle);
      geometry(leaf,[0x236954,0x68a845,0x3d945e,0x93be52][i%4],x,y+.46*s,z);
    }
  }
  function books(x,y,z,n,s=1) {
    for(let i=0;i<n;i++) {
      const h = (.52 + (i*3%7)*.035)*s;
      const a = x+i*.165*s;
      box([orange,cream,blue,red,gold,mint,ink][i%7],a,y+h*.5,z,.15*s,h,.4*s,.012);
      box(cream,a,y+h*.8,z+.202*s,.105*s,.02*s,.01);
      box(ink,a,y+h*.18,z+.202*s,.091*s,.043*s,.012);
    }
  }

  box(ink,0,-.42,0,13.02,.5,11.02,.14);
  box(darkOak,0,-.17,0,12.94,.31,10.94,.075);
  box(oak,0,-.025,0,12.84,.042,10.84);
  image(texture(1792,1510,floorboards),0,0,0,12.78,10.78,true,false);
  image(texture(900,652,rug),.22,.012,.58,5.83,4.26,true,false,true);
  const wallHeight = 4.46;
  // Left wall and timber frame.
  box(0x31595b,-6.39,wallHeight/2,0,.23,wallHeight,10.85);
  box(0xefd6aa,0,wallHeight/2,-5.39,12.95,wallHeight,.23);
  for (const y of [.15,4.46]) {
    box(darkOak,-6.34,y,0,.33,.21,10.96,.025);
    box(darkOak,0,y,-5.34,12.95,.21,.33,.025);
  }
  for (const [x,z] of [[-6.35,-5.29],[6.34,-5.29],[-6.35,5.3]]) {
    box(darkOak,x,2.24,z,.32,4.59,.32,.03);
  }
  for (let i=0;i<12;i++) box(i%2===0 ? oak : darkOak,-6.22,2.25,3.18+i*.172,.095,4.2,.135);
  for (let i=0;i<10;i++) box(darkOak,4.12+i*.212,2.24,-5.24,.141,4.3,.09);
  box(0xffdb95,-6.12,4.26,0,.05,.056,10.43,0,true);
  box(0xffdb95,0,4.26,-5.12,12.4,.056,.05,0,true);

  // A sunset window over the low archive cabinet.
  image(texture(960,520,skyline),-3.36,2.77,-5.205,5.04,2.55);
  for(let i=0;i<=4;i++) box(ink,-5.88+i*1.26,2.77,-5.15,.069,2.6,.14);
  for(const y of [1.49,3.48,4.046]) box(ink,-3.36,y,-5.15,5.12,.075,.14);
  box(darkOak,-3.36,1.425,-5.056,5.42,.126,.48,.028);
  part("experience",-4.37,-4.54,0,() => {
    box(darkOak,0,.63,0,2.92,1.15,.97,.045);
    box(oak,0,1.24,0,3,.13,1.04,.036);
    for(let i=0;i<3;i++) {
      const x = (i-1)*.928;
      box(0x462727,x,.63,.494,.87,1,.032);
      if(i===1) {
        for (const y of [.395,.884]) {
          box(oak,x,y,.54,.86,.46,.088,.02);
          box(ink,x,y,.604,.28,.06,.06,.015);
        }
      } else {
        box(oak,x,.114,.59,.881,.097,.43,.02);
        books(x-.34,.16,.55,6,.83);
      }
    }
    plant(-.95,1.31,-.04,.83,orange);
    books(-.28,1.31,0,5,.86);
    box(ink,1,1.71,0,.63,.79,.096,.02);
    box(cream,1,1.71,.062,.53,.68,.055);
    box(blue,1,1.71,.094,.38,.49,.055);
    ball(gold,1,1.73,.129,.129,.129,.034);
  });

  part("projects",-5.4,0,half,() => {
    box(ink,3.557,3.07,-.821,1.898,1.22,.096,.047);
    image(texture(514,310,(ctx,w,h) => {
      ctx.fillStyle = "#161d28";
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = "#d6ff64";
      ctx.font = "bold 197px monospace";
      ctx.textAlign = "center";
      ctx.shadowColor = "#c5ff37";
      ctx.shadowBlur = 30;
      ctx.fillText("GA_",w/2,h*.71);
    }),3.557,3.07,-.764,1.78,1.107);
    box(oak,.1,1.12,0,4.52,.16,1.48,.04);
    box(darkOak,.1,1.016,0,4.49,.06,1.45);
    for (const x of [-1.83,2.03]) box(ink,x,.55,0,.16,1.07,1.22,.03);
    box(graphite,-1.53,.55,.014,.89,1.02,1.23,.042);
    for (const y of [.26,.55,.84]) {
      box(ink,-1.53,y,.65,.81,.26,.056,.017);
      box(0x777582,-1.53,y,.686,.26,.04,.04,.007);
    }
    for(const [x,w,code] of [[-.91,1.67,true],[.75,1.48,false]]) {
      box(ink,x,1.242,-.19,.63,.08,.43,.024);
      box(ink,x,1.59,-.28,.08,.79,.1);
      box(ink,x,2.03,-.24,w,1.05,.13,.049);
      const monitor = image(texture(512,304,(ctx,a,b,random) => screen(ctx,a,b,code,random)),x,2.03,-.167,w-.092,.95);
      if (!code) monitor.userData.print = "monitor";
      box(mint,x,1.54,-.167,.061,.018,.018,0,true);
    }
    box(ink,-.13,1.213,.37,2.4,.024,.62,.013);
    box(graphite,-.28,1.254,.365,1.12,.067,.4,.035);
    for(let r=0;r<4;r++) for(let k=0;k<12;k++) {
      box([cream,cream,cream,0x73bdbc][(k+r)%4],-.78+k*.09,1.295,.23+r*.09,.074,.024,.072);
    }
    ball(cream,.65,1.27,.36,.089,.055,.14);
    pot(orange,-1.68,1.346,.412,.131,.29);
    pot(darkOak,-1.68,1.494,.412,.11,.008);
    plant(-1.94,1.203,-.273,.45);
    box(ink,1.94,1.776,-.069,.68,1.15,1.06,.04);
    box(graphite,1.94,1.797,.472,.62,1.01,.03);
    for(const y of [1.56,2.01]) {
      geometry(new TorusGeometry(.181,.029,8,26),0x9bf2d4,1.94,y,.505,true);
      ball(ink,1.94,y,.5,.105,.105,.034);
    }
    // Timber shelf, vinyl and a little clock.
    box(oak,.15,3.29,-.52,4.1,.095,.55,.014);
    books(-1.63,3.345,-.531,7,.91);
    plant(1.72,3.348,-.55,.52,gold);
    box(ink,1.07,3.61,-.546,.56,.54,.35,.057);
    ball(cream,1.07,3.62,-.35,.2,.2,.039);
    rod(ink,[1.07,3.62,-.306],[1.07,3.76,-.306],.015);
    rod(ink,[1.07,3.62,-.304],[1.18,3.58,-.304],.016);
    for(const y of [3.383,3.47,3.557]) box(y===3.47 ? red : cream,.113,y,-.52,.63,.077,.39,.014);
    // Task chair.
    pot(ink,-.1,.38,1.47,.09,.56);
    for(let i=0;i<5;i++) {
      const x = -.1+Math.cos(i*1.257)*.455, z=1.47+Math.sin(i*1.257)*.455;
      rod(ink,[-.1,.235,1.47],[x,.13,z],.039);
      ball(ink,x,.085,z,.084);
    }
    box(ink,-.1,.694,1.47,.924,.202,.894,.098);
    box(blue,-.1,1.192,1.855,.924,1.088,.203,.1);
    box(ink,-.1,1.177,1.953,.762,.781,.081,.04);
    for(const x of [-.58,.38]) {
      box(ink,x,.824,1.5,.059,.4,.065);
      box(ink,x,1.022,1.5,.11,.093,.53,.041);
    }
  });

  part("designs",1.42,-4.68,0,() => {
    for (const [i,x] of [[0,-.99],[1,.8]]) {
      box(darkOak,x,2.79,-.485,1.626,1.99,.126,.024);
      box(cream,x,2.79,-.413,1.531,1.875,.028);
      const artwork = image(texture(400,500,(ctx,w,h) => poster(ctx,w,h,i)),x,2.79,-.389,1.37,1.709,false,false);
      artwork.userData.print = "poster" + i;
    }
    box(blue,0,.59,0,3.25,1.03,.9,.027);
    box(oak,0,1.137,0,3.37,.14,1.01,.035);
    for(let i=-1;i<=1;i++) {
      box(0x408384,i*1.07,.585,.468,1.024,.929,.05,.02);
      ball(gold,i*1.07,.895,.517,.064);
    }
    plant(1.12,1.22,0,.61);
    for(let i=0;i<3;i++) box([gold,cream,red][i],-.97,1.259+i*.112,0,.8,.102,.58,.015);
    for(let i=0;i<7;i++) {
      const x=.115-.3+i*.04;
      rod([red,cream,blue,orange][i%4],[x,1.23,.08],[x+i*.058-.16,1.89-i%3*.08,.055],.023);
    }
    pot(orange,-.058,1.404,.083,.174,.38,.124);
  });

  part("playground",4.925,-4.015,.37,() => {
    box(ink,0,.697,0,1.39,1.394,1.126,.08);
    box(orange,0,.62,.558,1.153,1.13,.107,.034);
    box(ink,0,.788,.628,.532,.49,.086,.037);
    for(const x of [-.12,.12]) box(gold,x,.838,.686,.114,.173,.036,.014,true);
    for(const x of [-.695,.695]) box(gold,x,1.36,0,.133,2.72,1.17,.046);
    box(ink,0,1.988,-.075,1.38,1.239,.925,.034);
    box(red,0,1.32,.459,1.542,.188,.68,.049);
    rod(ink,[-.379,1.39,.588],[-.379,1.61,.588],.032);
    ball(red,-.379,1.64,.588,.109);
    for (let k=0;k<3;k++) pot([mint,gold,cream][k],.081+k*.17,1.451,.623,.071,.076);
    image(texture(400,320,(ctx,w,h,random) => {
      ctx.fillStyle = "#161624";
      ctx.fillRect(0,0,w,h);
      for(let i=0;i<85;i++) {
        ctx.fillStyle = "#6b82ae";
        ctx.fillRect(random()*w,random()*h,4,4);
      }
      ctx.fillStyle="#ffcc58";
      ctx.font="bold 52px monospace";
      ctx.textAlign="center";
      ctx.fillText("PLAY",200,94);
      const pixels = ["00011000","00111100","01111110","11111111","01111110","01100110","11000011"];
      pixels.forEach((row,i)=>[...row].forEach((pixel,j)=>{
        if(pixel==="1") {
          ctx.fillStyle = i===3 ? "#ff9354":"#7be8e8";
          ctx.fillRect(135+j*16,140+i*16,16,16);
        }
      }));
    }),0,1.963,.408,1.12,.898);
    box(orange,0,2.612,.111,1.55,.345,1.25,.064);
    box(0xffe985,0,2.61,.745,1.35,.215,.035,.016,true);
    plant(.93,0,.24,.79,blue);
  });

  part("profile",-3.93,3.53,1.89,() => {
    for (const x of [-1.23,1.23]) for (const z of [-.46,.46]) pot(darkOak,x,.15,z,.081,.3);
    box(0xb83e1f,0,.402,0,3.17,.41,1.42,.17);
    box(orange,0,.916,-.538,3.225,1.125,.452,.219);
    for (const i of [-1,1]) {
      box(orange,i*1.44,.699,.012,.415,.823,1.439,.18);
      box(0xff893d,i*.617,.657,.172,1.215,.297,1.048,.147);
      box(0xff8037,i*.614,1.087,-.273,1.205,.833,.427,.194);
      box(i===1 ? gold : cream,i*.86,1.051,.068,.616,.601,.279,.137,false,i*.21);
    }
  });
  plant(-5.67,0,2.902,1.35,0xd78859);
  pot(ink,-5.704,.072,4.762,.344,.144);
  pot(gold,-5.704,1.243,4.762,.041,2.395);
  pot(0xffdf8a,-5.704,2.388,4.762,.345,.569,.57,true);
  pot(gold,-5.704,2.102,4.762,.573,.027);

  part("contact",5.092,1.952,.37,() => {
    box(ink,0,.64,0,.188,1.259,.188,.023);
    box(ink,0,.078,0,.779,.156,.791,.032);
    box(red,0,1.556,0,1.235,.86,.858,.109);
    box(orange,0,2.012,0,1.322,.168,.932,.08);
    box(ink,0,1.795,.438,.788,.108,.035,.012);
    box(cream,0,1.451,.454,.497,.322,.042,.019);
    for(const i of [-1,1]) rod(red,[0,1.414,.48],[i*.228,1.586,.48],.017);
    rod(ink,[.656,1.509,0],[.656,2.243,0],.033);
    box(gold,.677,2.171,-.125,.067,.209,.315);
    for(const [x,z,s] of [[.76,.024,.496],[-.672,.871,.566],[-.17,.96,.349]]) {
      box(0xc89260,x,s/2,z,s,s,s,.015);
      box(cream,x,s+.001,z,.102,.006,s);
      box(cream,x,s-.064,z+s*.502,.102,.134,.009);
    }
  });
  plant(5.564,0,.968,.94);
  part(null,2.34,4.189,.26,() => {
    pot(darkOak,0,.252,0,.49,.498,.39);
    pot(oak,0,.543,0,.622,.136);
    for(let i=0;i<3;i++) box([blue,cream,red][i],-.127,.662+i*.098,.04,.498,.082,.384,.022);
    pot(cream,.318,.714,-.112,.118,.194);
    pot(darkOak,.318,.811,-.112,.104,.012);
  });

  for (const { parts, glowing, id } of batches.values()) {
    const mesh = new Mesh(mergeGeometries(parts),glowing ? lit : solids);
    mesh.castShadow = mesh.receiveShadow = !glowing;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    if (id) {
      mesh.userData.station = id;
      picks.push(mesh);
    }
  }
  return picks;
}
