import { frameScale } from './descent.js'
// Macro wildlife, in world units. Bake chitin and food once, animate limbs live.
const tau = 2 * Math.PI;
const sprites = new Map();

// Tight bounds matter at close zoom. Both halves of an articulated ant
// turn around the same pivot and only occupy a small part of its square.
function stamp(c, key, width, resolution, paint, left=-width/2, top=-width/2, height=width) {
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = width * resolution;
    sprite.height = height * resolution;
    const g = sprite.getContext('2d');
    g.scale(resolution, resolution);
    g.translate(-left, -top);
    g.lineJoin = g.lineCap = 'round';
    paint(g);
    sprites.set(key, sprite);
  }
  c.drawImage(sprite, left, top, width, height);
}

function oval(c, x, y, w, h, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function line(c, color, width, x, y, ...points) {
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function ball(c, x, y, w, h, colors, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(w, h);
  const shade = c.createRadialGradient(-.27, -.51, .01, 0, 0, 1);
  colors.forEach((color, i) => shade.addColorStop(i / (colors.length - 1), color));
  oval(c, 0, 0, 1, 1, shade);
  c.restore();
}

const ink = '#170e0c';
const black = ['#958d86', '#494043', '#291e1a', '#120e11', '#0b090a', '#473329'];
const chestnut = ['#ffb66d', '#c6542c', '#982c1c', '#632511', '#2d0e0a', '#571a15'];
const amber = ['#fffedc', '#ffdf69', '#f99622', '#dc5b0c', '#8d380e'];
const meat = ['#fff8e0', '#ffc39b', '#eb7d68', '#b84134', '#702416'];

// Dorsal field marks. Use broader patches of reflected color for overview
// and keep the cuticle seams, eye facets and small teeth for a closer look.
const bronze = ['#ffe3a9','#cc7d3d','#93401a','#5f210e','#32130b','#190e08'];
const russet = ['#ffc88b','#bd5324','#9f2c12','#782612','#40150c','#1d0e0c'];
const umber = ['#c9996c','#824122','#5c2c17','#451b10','#25120e','#130c0b'];
const slate = ['#d1d6d0','#74777c','#39343a','#241a19','#190f0c','#0c0a0a'];
const forms = {
  trail:{body:black,back:slate,face:black,leg:'#ab6430',wide:5.56,club:true},
  guard:{body:russet,back:slate,face:umber,leg:'#bc6431',wide:4.85},
  seed:{body:bronze,back:russet,face:bronze,leg:'#cc752e',wide:6.09},
  fungus:{body:umber,back:umber,face:bronze,leg:'#b15f30',wide:5.92},
  rival:{body:chestnut,back:chestnut,face:chestnut,leg:'#d47941',wide:5,club:true}
}
function enamel(c, path, x, y, radius, palette) {
  const shade = c.createRadialGradient(x-.27*radius,y-.5*radius,0,x,y,radius);
  palette.forEach((color,i)=>shade.addColorStop(i/(palette.length-1),color));
  c.fillStyle = shade;
  c.fill(path);
  c.strokeStyle = ink;
  c.lineWidth = .65;
  c.stroke(path);
}
function antShell(c, queen, kind) {
  const {body,back} = forms[kind];
  const wood = kind==='guard';
  const cutter = kind==='fungus';
  const x = queen ? -16.6 : wood ? -12.7 : -13.25;
  const w = queen ? 11.1 : wood ? 8.5 : 7.65;
  const h = queen ? 8.65 : cutter ? 5.38 : 5.91;
  line(c, ink, 2.29, x, 0, 14, 0);
  // Broad first tergite with a tapered end, thin reflected edges on each plate.
  c.save();
  c.translate(x,0);
  c.scale(w,h);
  c.beginPath();
  c.moveTo(-1.04,0);
  c.bezierCurveTo(-1,-.53,-.54,-1.04,.06,-1.02);
  c.bezierCurveTo(.75,-1.03,1.02,-.65,1.02,0);
  c.bezierCurveTo(1.02,.65,.75,1.03,.06,1.02);
  c.bezierCurveTo(-.54,1.04,-1,.53,-1.04,0);
  c.closePath();
  c.lineWidth=.12; c.strokeStyle=ink; c.stroke();
  c.clip();
  ball(c,.03,0,1.1,1.08,back);
  c.scale(1/w,1/h);
  for(const f of [-.66,-.35,.04,.47]){
    for(const offset of [0,.45]){
      const bx = w*f+offset;
      c.beginPath();
      c.moveTo(bx+1,-h);
      c.quadraticCurveTo(bx-3.2,0,bx+1,h);
      c.strokeStyle = offset ? (queen?'#ffcb79b0':'#ffdeb648') : '#160809b5';
      c.lineWidth = offset ? .46 : .79;
      c.stroke();
    }
  }
  oval(c,.36,-h*.58,w*.38,h*.1,'#fff2d75f',-.06);
  oval(c,.83,h*.73,w*.48,h*.08,'#ae755334',-.06);
  c.restore();
  if(wood)ball(c,-3.55,0,1.46,2.88,body);
  else{
    ball(c,-5.33,0,1.72,2.46,body);
    ball(c,-2.33,0,1.48,1.95,body);
  }
  if(!queen&&(cutter||kind==='trail')){
    // Spines lie behind the middle body. The smaller pavement teeth sit
    // at the rear. The leafcutter has three pairs.
    for(const d of [-1,1])for(const [bx,dx,dy] of (cutter ?
      [[.25,-2.31,4.39],[3.29,.67,5.34],[6.23,4.24,6.23]] : [[.24,-1.61,3.67]])){
      const tooth = new Path2D();
      tooth.moveTo(bx-1.26,d*1.42);
      tooth.lineTo(dx,d*dy);
      tooth.lineTo(bx+1.15,d*1.55);
      enamel(c,tooth,bx,d*2,3,body);
      line(c,'#ffd594ad',.35,bx,d*2.4,dx,d*dy);
    }
  }
  const shape = new Path2D(queen ?
    'M-1.73 0 C-1.67 -4 -.22 -5.23 3.4 -5.23 C7 -5.23 9 -3.21 9 0 C9 3.21 7 5.23 3.4 5.23 C-.22 5.23 -1.67 4 -1.73 0Z' :
    'M-1.39 0 Q-1.36 -3 .94 -2.67 C2.27 -2.43 3.1 -3.97 5.36 -3.74 C7.72 -3.68 8.41 -1.78 8.41 0 C8.41 1.78 7.72 3.68 5.36 3.74 C3.1 3.97 2.27 2.43 .94 2.67 Q-1.36 3 -1.39 0Z');
  enamel(c,shape,3.85,0,queen?6:5.3,body);
  if(queen){
    // Wing bases on a dealate queen. She remains in the nest.
    for(const d of [-1,1]){
      oval(c,2.1,3.91*d,1.68,.74,ink,-.45*d);
      line(c,'#eaaf62aa',.41,.9,4.09*d,3.25,3.2*d);
    }
    line(c,'#120b09a0',.7,1,-3.7,1.6,0,1,3.7);
  }else{
    line(c,'#1f100aac',.42,2.31,-2.36,2.9,0,2.31,2.36);
    line(c,'#b6886269',.34,3.99,-3.2,3.47,0,3.99,3.2);
  }
  oval(c,5.41,-2.13,1.33,.36,'#ffeec355');
}

function head(c,kind,large) {
  const {face} = forms[kind];
  const cutter = kind==='fungus';
  const wide = large?7.62:forms[kind].wide;
  for(const d of [-1,1]){
    const jaw = new Path2D();
    jaw.moveTo(15.7,d*2.83);
    jaw.quadraticCurveTo(19.5,d*3.41,20.1,d*.2);
    jaw.lineTo(18.96,d*.93); jaw.lineTo(18.9,d*.4); jaw.lineTo(16.1,d*1.22);
    enamel(c,jaw,17.33,d*2.2,2.46,umber);
    line(c,'#ffd18c99',.34,17.96,d*2.49,19.32,d*1.43);
  }
  c.save();
  c.scale(1,wide/5.5);
  const shape = new Path2D(cutter ?
    'M9.22 0 C4.12 -3.45 8.5 -6.98 13.54 -5.12 Q18.5 -3.75 18.1 0 Q18.5 3.75 13.54 5.12 C8.5 6.98 4.12 3.45 9.22 0Z':
    'M7.46 0 C6.49 -5.16 8.18 -5.52 10.27 -5.45 C15.32 -5.78 18.59 -4.43 18.02 0 C18.59 4.43 15.32 5.78 10.27 5.45 C8.18 5.52 6.49 5.16 7.46 0Z');
  enamel(c,shape,12.74,0,6.5,face);
  c.clip(shape);
  if(kind==='trail'||kind==='seed'){
    for(let i=-3;i<=3;i++){
      c.beginPath(); c.moveTo(8.31,i*1.37); c.quadraticCurveTo(13,i*.91,16.91,i*1.16);
      c.lineWidth=.32;c.strokeStyle='#100a0969';c.stroke();
    }
  }
  if(cutter){
    line(c,'#461808a1',.55,8.25,0,11.3,0,14.75,0);
    oval(c,10.04,2.59,1.74,.73,'#f2b06744',-.15);
  }
  oval(c,11.8,-3.35,2.21,.55,'#fff5d74d',-.08);
  c.restore();
  for(const d of [-1,1]){
    ball(c,13.53,d*wide*.91,1.49,1.08,['#7d736b','#000','#130b08']);
    oval(c,13.79,d*wide*.91-.37,.33,.3,'#fffbd2');
  }
}
// The fungus garden receives one clipping alongside a deposited sugar
// load. Preserve the amber food cue while the leaf rocks around the jaws.
function clipping(c) {
  const cut = new Path2D('M-3 0 Q-2 -7 3.2 -10.65 L4 -9.6 L4.74 -11.5 Q9 -14 13.6 -13 Q16 -8 10.9 -4.6 L9 -4.72 L9.2 -3.67 Q4 0 -3 0Z');
  const shade = c.createLinearGradient(1,-12,11,-4);
  shade.addColorStop(0,'#bfdc51');
  shade.addColorStop(.5,'#73ae3d');
  shade.addColorStop(1,'#38571a');
  c.fillStyle = shade;
  c.fill(cut);
  c.lineWidth = .53;
  c.strokeStyle = '#243017';
  c.stroke(cut);
  line(c,'#f8f2a5c9',.47,-3,0,3,-6,10,-11);
  line(c,'#f3edaa96',.34,3.8,-9.45,3.7,-6.59,9.36,-6.62);
  line(c,'#f3edaa96',.32,6.8,-11.74,6.44,-8.62,12.33,-9.53);
}

// Transient presentation only. The simulation owns position and intent.
// Sample once per fixed tick, even for workers outside the camera, so skipping
// a display frame never skips a turn. Reset poses at the surface transition.
const poses = new Map();
let previousWorld;
const stance = .61;
const reachLength = 5;
const stride = 2 * reachLength / stance;
const seedAngle = a => Math.abs(Number(a.id) || 0) * 9.3;

// The pantry piles begin 24 units to either side, below the end of
// the tunnel. Step round toward the correct one, then press the load
// against it. The simulation keeps the cargo until the actual receipt.
export function deliveryPose(a) {
  if (!a.inside || a.task !== 'deposit' || !a.load) return null;
  const toward = Math.atan2(21, a.load === 'sugar' ? -24 : 24);
  const start = a.angle ?? 0;
  const delta = Math.atan2(Math.sin(toward - start), Math.cos(toward - start));
  const t = Math.min(1, a.progress / .28);
  const set = Math.max(0, Math.min(1, (a.progress - .34) / .66));
  return {
    angle:start + delta * t*t * (3 - 2*t),
    lean:set*set * (3 - 2*set),
  };
}

export function sampleMotion(s) {
  if (s !== previousWorld) {
    poses.clear();
    previousWorld = s;
  }
  for (const a of s.ants) {
    const x = a.inside ? a.ux : a.x;
    const y = a.inside ? a.uy : a.y;
    const placing = deliveryPose(a);
    const target = placing?.angle ?? (a.task === 'feed' ? 0 : a.angle);
    const prev = poses.get(a.id);
    const dt = s.time - prev?.time;
    if (!prev || !(dt > 0 && dt < .15) || prev.inside !== a.inside) {
      poses.set(a.id, { x, y, inside: a.inside, time: s.time, angle: target,
        phase: seedAngle(a), turn: 0, effort: 0 });
      continue;
    }
    const difference = target - prev.angle;
    const arc = Math.atan2(Math.sin(difference), Math.cos(difference));
    // Up to 36 degrees per tick. Let the head probe into the turn first.
    const turn = Math.sign(arc) * Math.min(Math.abs(arc) * .73, 19 * dt);
    const travel = Math.hypot(x - prev.x, y - prev.y);
    // Keep the two most recent adjacent samples, separate from the save.
    prev.before = travel < 16 ? {x:prev.x, y:prev.y, phase:prev.phase, angle:prev.angle,
      effort:prev.effort, turn:prev.turn} : null;
    // The rear feet step in an arc during a turn at the pantry.
    const strideDistance = travel / frameScale(a) + (placing ? 15 * Math.abs(turn) : 0);
    const activity = a.task === 'dig' ? .74 : Math.min(1, (placing ? strideDistance : travel) / (dt * 18));
    prev.effort += (activity - prev.effort) * (activity > prev.effort ? .92 : .43);
    prev.phase += tau * (a.task === 'dig' ? 44 * dt : strideDistance) / stride;
    prev.angle += turn;
    prev.turn = turn;
    prev.time = s.time;
    prev.x = x;
    prev.y = y;
  }
  // Lost workers need no further samples.
  for (const id of poses.keys()) {
    if (poses.get(id).time !== s.time) poses.delete(id);
  }
}

// A frame between ticks needs the same fraction of stride, yaw and ground
// displacement. Never blend across a nest change, teleport or different world.
export function surfacePose(s, a, fraction) {
  const pose = poses.get(a.id);
  const old = pose?.before;
  if (previousWorld !== s || !old || pose.time !== s.time || a.inside ||
      pose.x !== a.x || pose.y !== a.y || fraction >= 1) return a;
  const mix = key => old[key] + (pose[key] - old[key]) * fraction;
  return {x:mix('x'), y:mix('y'), angle:mix('angle'), phase:mix('phase'),
    effort:mix('effort'), turn:mix('turn')};
}

export function drawAnt(c, a, time = 0, spot = a, species = a.species) {
  const kind = a.rival?'rival':Object.hasOwn(forms,species)?species:'trail';
  const form = forms[kind];
  const large = !a.queen&&kind==='fungus'&&a.career?.frame?.size===1;
  c.save();
  c.translate(spot.x, spot.y);
  if (a.career?.frame) c.scale(frameScale(a), frameScale(a));
  const seed = seedAngle(a);
  const pose = poses.get(a.id);
  const sample = spot !== a ? spot : pose?.time === time ? pose : null;
  const phase = sample?.phase ?? (time * tau * 70 / stride + seed);
  const active = sample?.effort ?? (a.moving ? 1 : 0);
  const placing = deliveryPose(a);
  const angle = sample?.angle ?? placing?.angle ?? (a.angle || 0);
  const scan = Math.sin(2.7 * time + seed) * Math.sin(1.29 * time + seed);
  if (a.queen) c.scale(1.43, 1.43);
  oval(c, 1.2, 2.8, a.queen ? 25 : 20, a.queen ? 9 : 6, '#1a0b0366', angle);
  c.rotate(angle);
  c.lineCap = c.lineJoin = 'round';

  // Alternating tripods. During the long stance phase the foot slides
  // backward under the body. The return is short and the tibia folds.
  for (const sign of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const step = (phase / tau + (sign * (j ? 1 : -1) > 0 ? 0 : .5)) % 1;
      const swing = Math.max(0, (step - stance) / (1 - stance));
      const pivot = placing && Math.abs(sample?.turn || 0) > .001 ? -sign * Math.sign(sample.turn) : 1;
      const reach = pivot * active * (swing ? -Math.cos(swing * Math.PI) : 1 - 2 * step / stance);
      const lift = active * Math.sin(Math.PI * swing);
      const hip = 2.4 + 3.3 * j;
      const kneeX = hip + j * (j===1?4.83:6) + reach * 2;
      const kneeY = sign * (9.8 + lift - j + (large&&j===1?1.56:0));
      const foot = (j < 0 ? -15 : j ? 15 : -.6) + reachLength * reach;
      const footY = sign * (16 - j * 2.3 - lift * 4);
      const tip = foot + (j || -.7) * 3;
      line(c, '#17090055', 2, hip, 0, kneeX + .6, kneeY + 1.8, foot, footY + .5, tip, footY + sign * 2);
      line(c, ink, 2.05, hip, sign, kneeX, kneeY);
      line(c, '#32190f', 1.32, kneeX, kneeY, foot, footY);
      line(c, ink, .96, foot, footY, tip, footY + sign * 2);
      line(c, form.leg, .56, hip, sign, kneeX, kneeY - .4, foot, footY - .4);
    }
  }
  // Rock the body above the planted tripod, not the tips on the ground.
  c.rotate(.012 * active * Math.sin(phase) + .043 * (1-active) * scan);
  if (placing) c.translate(2.2 * placing.lean, 0);
  stamp(c, 'ant-' + !!a.queen + '-' + kind, a.queen?45:39, 4,
    g => antShell(g, a.queen, kind), a.queen?-29:-23, a.queen?-10:-7, a.queen?20:14);
  c.translate(8, 0);
  c.rotate(.38 * (sample?.turn ?? 0) + (a.load ? .025 : .17 - active*.12) * scan);
  c.translate(-8, 0);
  for (const sign of [-1, 1]) {
    const t = time * (5.1 + .59 * sign) + seed + sign * 2;
    const angle = .87+.23*Math.cos(t)+(a.load ? .14 : 0);
    const sweep = .21+.74*Math.sin(t*1.22) + (a.load ? .16 : 0);
    const x = 15 + 8.45*Math.cos(angle), y = sign*(2.51+8.45*Math.sin(angle));
    const dx = Math.cos(sweep), dy = sign*Math.sin(sweep);
    const tipX = x+8.74*dx, tipY = y+8.74*dy;
    line(c,ink,.99,15,sign*2.51,x,y,tipX,tipY);
    line(c,form.club?'#32190f':'#31170b',form.club?1.62:.84,tipX,tipY,tipX+2.41*dx,tipY+2.41*dy);
  }
  stamp(c, 'head-' + kind + '-' + large, 17, 4, g => head(g, kind, large), 5, -9, 18);
  if (a.load) {
    c.translate(22.6, 0);
    c.rotate(.15 * active * Math.sin(phase));
    if(kind==='fungus'&&a.load==='sugar'&&a.source>=0&&a.tripRecord?.kind==='sugar'){
      c.save();
      c.rotate(.09*Math.sin(time*4.3+seed));
      stamp(c,'clipping',21,4,clipping,-5,-15,17);
      c.restore();
    }
    stamp(c, 'load-' + a.load, 17, 4, g => {
      const colors = a.load === 'protein' ? meat : amber;
      ball(g, 0, 0, 5, 5.6, colors);
      ball(g, 2.8, -3, 3, 2.4, colors);
      oval(g, -1.4, -2.7, 1, .8, '#ffffd6');
    });
  }
  c.restore();
}

function fruit(c, plum, rand) {
  const flesh = plum
    ? ['#fff5d1','#fde580','#f4ae4e','#ae4238','#712337']
    : ['#fffabc','#ffe063','#ffa036','#e74516','#b52414','#711f11'];
  const skin = plum
    ? ['#dec2d1','#bc7c99','#805184','#512855','#361b37','#522645']
    : ['#ffeb8d','#ffb336','#fa6735','#e5361b','#a82c1d','#702416'];
  // A slab of fallen, torn fruit, with a curl of skin at the rim.
  ball(c, 1, 1, 44, 36, skin, -.4);
  ball(c, -4, -6, 40, 27, flesh, -.48);
  c.save();
  oval(c, -4, -6, 40, 27, '#0000', -.48);
  c.clip();
  for (let i = 0; i < 520; i++) {
    const t = rand() * tau;
    const x = Math.cos(t) * rand() * 40, y = Math.sin(t) * rand() * 33;
    oval(c, x, y, .3 + rand() * 3.9, .2 + rand() * 1.1, rand() < .55 ? '#fff5ae54' : '#95241629', t);
  }
  for (let i = 0; i < 40; i++) {
    const t = rand() * tau;
    const r = rand() * 13;
    oval(c, 7 + Math.cos(t) * r * 1.4, -1 + Math.sin(t) * r, 5, 1.15, '#a028194f', t - .3);
  }
  c.restore();
  for (let i = 0; i < 90; i++) {
    const t = rand() * 2.85;
    oval(c, 40 * Math.cos(t), 31 * Math.sin(t) - 6 * Math.cos(t), .2 + rand(), .32, '#ffe9aa68', -t);
  }
  for (const [x,y,r] of [[-27,5,3],[14,-19,4],[18,-20,1.6],[2,12,1.8],[-1,-16,1]]) {
    ball(c, x, y, r, r, ['#ffffe7','#fbc23f','#cb6a18','#ffe163']);
    oval(c, x - r * .4, y - r * .58, r * .39, r * .27, 'white');
  }
}

function insect(c, name, rand) {
  const beetle = name === 'beetle', moth = name === 'moth';
  const shell = beetle
    ? ['#f0f17a','#70af4a','#197963','#114450','#14222b','#836732']
    : ['#fcce81','#976735','#59391e','#382210','#241507'];
  c.rotate(beetle ? -.7 : moth ? .41 : -.51);
  for (const d of [-1,1]) {
    c.save();
    c.scale(1, d);
    for (let j = beetle || moth ? -1 : 0; j < 2; j++) {
      const hip = 5 + j * 10;
      const knee = hip + j * 11;
      line(c, ink, 4, hip, 4, knee, 23, knee - 5, 33, knee - 10, 33);
      line(c, '#8f6036', 1.3, hip, 4, knee - .5, 23, knee - 6, 33);
    }
    line(c, ink, 1.5, 23, 4, 34, 12, 41, beetle ? 13 : 18, 44, beetle ? 10 : 24);
    if (moth) {
      // Layered hindwings and forewings, interrupted bands of scales.
      ball(c, -14, 17, 23, 14, ['#eed594','#e49944','#582e26'], -.47);
      c.save();
      const path = new Path2D('M15 4 Q14 32 -11 53 Q-40 49 -36 29 Q-2 0 15 4');
      const wing = c.createLinearGradient(4, 7, -24, 44);
      ['#7a3e21','#dca45f','#ffe4b2','#b3683d','#f4cd90','#462926','#eeaf58']
        .forEach((v,i)=>wing.addColorStop(i/6,v));
      c.fillStyle = wing;
      c.fill(path);
      c.clip(path);
      for (let j = 0; j < 12; j++) line(c, '#72301755', .9, 11, 4, -40 + j * 4, 21 + j * 5);
      for (let j = 0; j < 440; j++) oval(c, rand() * 50 - 36, rand() * 55, 1.1, .6, j % 2 ? '#370f105c' : '#fff7ce66');
      for (const [x, y] of [[-8,32],[-20,28]]) {
        ball(c, x, y, 4.6, 5.3, ['#ccb299','#412127','#1e1210','#ffeaac']);
        oval(c, x - 1, y - 1, 1.3, 2, '#fff0cb');
      }
      c.restore();
    } else if (!beetle) {
      ball(c, -10, 16, 23, 5, shell, -.41);
      line(c, ink, 2.8, -30, 25, -7, 33, 1, 41);
      for (let i=0; i<6; i++) line(c, '#59391e', 1, -29 + 4*i, 25 + i*1.4, -33 + 4*i, 27 + i*1.4);
    }
    c.restore();
  }

  ball(c, 23, 0, 10, 10, shell);
  for (const d of [-1,1]) ball(c, 26, d * 7.5, 4, 3.8, black);
  ball(c, 11, 0, 11, beetle ? 16 : 10, shell);
  ball(c, -15, 0, 23, beetle ? 19 : 9, shell);
  if (beetle) {
    for (const d of [-1, 1]) {
      ball(c, -15, d * 8, 23, 10, shell);
      for (let j = 1; j < 6; j++) {
        const y = j * d * 2.7;
        line(c, '#0a191e88', .9, -34 + j, y * .51, -21, y, -10, y, 3, y * .7);
      }
      oval(c, -18, d * 8 - 4, 7, 1.3, '#f4ffc75c');
    }
  } else {
    for (let j = -30; j <= -6; j += 5) line(c, '#ffdf976b', 1.2, j, -6, j-2, -1, j, 6);
    if (moth) {
      for (let i = 0; i < 120; i++) oval(c, rand()*22, rand()*17-9, 2.1, .5, '#ffefd879', rand()-.5);
    }
  }
}

function meal(c, name, protein) {
  let seed = 731;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const shade = c.createRadialGradient(3, 6, 0, 3, 6, 53);
  shade.addColorStop(0, '#1a0d03e0');
  shade.addColorStop(.63, '#1a0d0390');
  shade.addColorStop(1, '#1a0d0300');
  oval(c, 3, 6, 53, 53, shade);
  if (protein) insect(c, name, rand);
  else fruit(c, name === 'plum', rand);
}

export function drawFood(c, f, time = 0) {
  const protein = f.kind === 'protein';
  const name = /peach|plum|beetle|moth|cricket/i.exec(f.name)?.[0].toLowerCase() || (protein ? 'beetle' : 'peach');
  const left = Math.sqrt(Math.max(0, f.amount / f.max));
  c.save();
  c.translate(f.x, f.y);
  if (left > 0) {
    const size = (.56 + .44 * left) * (f.heavy ? 1.18 : 1);
    c.scale(size, size);
    stamp(c, 'meal-' + name, 144, 3, g => meal(g, name, protein));
    oval(c, -17, -12, 3, 1.2, 'rgba(255,255,225,' + (.27 + .25 * Math.sin(3 * time + f.id)) + ')');
  }
  // A spent site is still recognizable from its scattered crumbs.
  stamp(c, 'crumbs-' + (left ? f.kind : 'spent'), 96, 3, g => {
    for (const [x,y,r] of [[-37,16,5],[-38,24,3],[19,33,4],[24,37,1.7],[-27,14,2]]) {
      ball(g, x, y, r, .8*r, left ? (protein ? meat : amber) : black);
    }
  });
  c.restore();
}
