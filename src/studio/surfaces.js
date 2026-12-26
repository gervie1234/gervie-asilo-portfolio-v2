import { CanvasTexture, SRGBColorSpace } from "three";

export function texture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  let seed = width + height;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  draw(ctx, width, height, random);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function floorboards(ctx, w, h, random) {
  ctx.scale(w / 1260, h / 1060);
  rect(ctx, 0, 0, 1260, 1060, "#744431");
  for (let row = 0; row < 22; row++) {
    for (let x = -(row * 128 % 345); x < 1260; x += 345) {
      const y = row * 50;
      rect(ctx, x, y, 343, 48, ["#c98559","#d79763","#d8976a","#e1a26d","#d28f5a"][Math.floor(random() * 5)]);
      rect(ctx, x, y, 343, 2, "#ffeabb55");
      for (let i = 0; i < 40; i++) {
        rect(ctx, x + random() * 235, y + random() * 48, 16 + random() * 94, 0.5 + random(), i % 2 ? "#ffdb9f38" : "#94462721");
      }
    }
  }
  const shade = ctx.createRadialGradient(790, 545, 40, 600, 500, 825);
  shade.addColorStop(0, "#ffdfac11");
  shade.addColorStop(1, "#45132899");
  rect(ctx, 0, 0, 1260, 1060, shade);
  for (const [x, y, rx, ry] of [[80,540,135,320],[105,105,292,174],[238,905,295,160],
    [760,70,263,112],[1130,114,134,155],[1146,737,124,210],[869,969,133,102],[225,540,90,96]]) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(rx,ry);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0, "#331323cc");
    g.addColorStop(0.52, "#46111c78");
    g.addColorStop(1, "#48102100");
    rect(ctx,-1,-1,2,2,g);
    ctx.restore();
  }
  ctx.save();
  ctx.transform(1, 0, 0.68, 1, -80, 0);
  ctx.filter = "blur(5px)";
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) rect(ctx, 182 + i * 113, 86 + j * 228, 99, 208, "#ffee947a");
  }
  ctx.restore();
}

export function skyline(ctx, w, h, random) {
  const gradient = ctx.createLinearGradient(0,0,0,h);
  ["#8572ab","#ee8490","#ffb069","#ffe8aa"].forEach((color,i) => gradient.addColorStop(i / 3, color));
  rect(ctx,0,0,w,h,gradient);
  ctx.shadowBlur = 65;
  ctx.shadowColor = "#fff1a7";
  circle(ctx, w * .69, h * .52, h * .177, "#fff7cd");
  ctx.shadowBlur = 0;
  for (let i = 0; i < 24; i++) {
    rect(ctx, random()*w, random()*h*.52, random()*170+30, random()*12+1, "#ffe2bd4a");
  }
  for (const [layer, color] of ["#d07781","#955878","#503e65","#272f49"].entries()) {
    for (let x = -5; x < w;) {
      const wide = 18 + random() * 68;
      const top = h * (.25 + .12 * layer + random() * .31);
      rect(ctx,x,top,wide,h,color);
      rect(ctx,x+wide*.23,top-8,wide*.46,10,color);
      rect(ctx,x+wide*.5,top-34,3,35,color);
      rect(ctx,x,top,3,h,"#ffcf854a");
      for (let y = top+12; y < h; y+=15) {
        for (let u = x+7; u < x+wide-7; u+=10) {
          if (random()<.36) rect(ctx,u,y,5,7,"#ffdf97c0");
        }
      }
      x += wide + random()*6;
    }
  }
}

export function screen(ctx, w, h, code, random) {
  rect(ctx,0,0,w,h,"#101621");
  if (code) {
    for (let y = 26; y < h-15; y+=19) {
      rect(ctx,18,y,12,6,"#47536d");
      let x = 55 + 19*Math.floor(random()*5);
      for (let i = 0; i < 4; i++) {
        const size = random()*58 + 14;
        rect(ctx,x,y,size,8,["#fa8179","#b896ec","#84cdc9","#d7f692"][(i+y)%4]);
        x+=size+12;
      }
    }
  } else {
    ctx.font = "bold 130px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#d6ff64";
    ctx.fillText("</>", w/2, h*.64);
  }
}

export function poster(ctx, w, h, style) {
  rect(ctx,0,0,w,h,"#f6ddb1");
  if (style === 0) {
    circle(ctx,175,144,110,"#ed4b20");
    for (let i=0; i<8; i++) {
      ctx.beginPath();
      ctx.moveTo(-10,h);
      ctx.lineTo(-10,280+i*30);
      ctx.bezierCurveTo(120,190+i*18,165,405+i*19,420,170+i*34);
      ctx.lineTo(420,h);
      ctx.fillStyle = ["#402837","#f6b33c","#0d675f","#10353f"][i%4];
      ctx.fill();
    }
  } else {
    rect(ctx,0,0,w,h,"#123a43");
    for (let i=0; i<5; i++) {
      for (let j=0; j<4; j++) {
        ctx.save();
        ctx.translate(j*100+50,i*100+50);
        ctx.rotate((i+j*3)*Math.PI/2);
        rect(ctx,-50,-50,100,100,["#ef633e","#173644","#ffbf38","#52aa92"][(i+j)%4]);
        ctx.beginPath();
        ctx.moveTo(-50,-50);
        ctx.arc(-50,-50,100,0,Math.PI/2);
        ctx.fillStyle = ["#fae3bd","#0e5157","#ee6739"][(i+j)%3];
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

export function rug(ctx,w,h,random) {
  ctx.fillStyle = "#21474a";
  ctx.beginPath();
  ctx.roundRect(1,1,w-2,h-2,80);
  ctx.fill();
  for (const [offset,width,color] of [[15,8,"#edbe76"],[32,3,"#edbe76"],[57,2,"#538c80"]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.roundRect(offset,offset,w-2*offset,h-2*offset,80-offset);
    ctx.stroke();
  }
  for (let y=100; y<h-80; y+=62) {
    for (let x=98; x<w-80; x+=62) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.PI/4);
      rect(ctx,-4,-4,8,8,"#67a193");
      ctx.restore();
    }
  }
  for(let i=0;i<9000;i++) rect(ctx,50+random()*(w-100),50+random()*(h-100),5,1,"#ffe0c319");
}

export function shadow(ctx,w,h) {
  const g = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0, "#120816c0");
  g.addColorStop(.4, "#180d2870");
  g.addColorStop(1, "#190e2400");
  rect(ctx,0,0,w,h,g);
}
