import { frameScale } from './descent.js'
// Macro wildlife, in world units. Bake chitin and food once, animate limbs live.
const tau = 2 * Math.PI;
const sprites = new Map();

function stamp(c, key, width, resolution, paint) {
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = width * resolution;
    const g = sprite.getContext('2d');
    g.scale(resolution, resolution);
    g.translate(width / 2, width / 2);
    g.lineJoin = g.lineCap = 'round';
    paint(g);
    sprites.set(key, sprite);
  }
  c.drawImage(sprite, -width / 2, -width / 2, width, width);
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

function antShell(c, queen, rival) {
  const shell = rival ? chestnut : black;
  const x = queen ? -16 : -12;
  const w = queen ? 11 : 7.5, h = queen ? 8.6 : 5.7;
  line(c, ink, 3, x, 0, 14, 0);
  ball(c, x, 0, w, h, shell);
  c.save();
  oval(c, x, 0, w, h, '#0000');
  c.clip();
  for (let i = -2; i <= 1; i++) {
    const bx = x + i * w * .36;
    for (const offset of [0, .48]) {
      c.beginPath();
      c.moveTo(bx + offset, -h);
      c.quadraticCurveTo(bx - 4 + offset, 0, bx + offset, h);
      c.strokeStyle = offset ? (queen ? '#ffbf7099' : '#ffdfb630') : '#0b050685';
      c.lineWidth = offset ? .48 : .68;
      c.stroke();
    }
  }
  oval(c, x + .5, -h * .59, w * .36, h * .11, '#fff6d34d');
  c.restore();
  // Two waist nodes and an enlarged flight-muscle case on the queen.
  ball(c, -5.2, 0, 1.85, 2.2, shell);
  ball(c, -2.6, 0, 1.55, 1.85, shell);
  ball(c, .1, 0, 2.6, 3.25, shell);
  ball(c, 4.4, 0, queen ? 6.4 : 3.9, queen ? 5 : 3.45, shell);
}

function head(c, rival) {
  const shell = rival ? chestnut : black;
  for (const sign of [-1, 1]) {
    line(c, ink, 1.65, 16, sign * 2.1, 18.7, sign * 1.9, 19.9, sign * .4);
    line(c, '#b57036', .5, 18.8, sign * 1.9, 19.9, sign * .4);
  }
  ball(c, 12.4, 0, 5.75, 5, shell);
  for (const sign of [-1, 1]) {
    ball(c, 13.6, sign * 4.42, 1.55, 1.09, ['#726253','#000','#191212']);
    oval(c, 13.85, sign * 4.42 - .35, .37, .3, '#fffbd2');
  }
  oval(c, 11.9, -3.1, 1.75, .39, '#fff5d754');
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

export function sampleMotion(s) {
  if (s !== previousWorld) {
    poses.clear();
    previousWorld = s;
  }
  for (const a of s.ants) {
    const x = a.inside ? a.ux : a.x;
    const y = a.inside ? a.uy : a.y;
    const target = a.task === 'feed' ? 0 : a.angle;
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
    const activity = a.task === 'dig' ? .74 : Math.min(1, travel / (dt * 18));
    prev.effort += (activity - prev.effort) * (activity > prev.effort ? .92 : .43);
    prev.phase += tau * (a.task === 'dig' ? 44 * dt : travel / frameScale(a)) / stride;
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

export function drawAnt(c, a, time = 0, spot = a) {
  c.save();
  c.translate(spot.x, spot.y);
  if (a.career?.frame) c.scale(frameScale(a), frameScale(a));
  const seed = seedAngle(a);
  const pose = poses.get(a.id);
  const sample = spot !== a ? spot : pose?.time === time ? pose : null;
  const phase = sample?.phase ?? (time * tau * 70 / stride + seed);
  const active = sample?.effort ?? (a.moving ? 1 : 0);
  const angle = sample?.angle ?? (a.angle || 0);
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
      const reach = active * (swing ? -Math.cos(swing * Math.PI) : 1 - 2 * step / stance);
      const lift = active * Math.sin(Math.PI * swing);
      const hip = 2.4 + 3.3 * j;
      const kneeX = hip + j * 6 + reach * 2;
      const kneeY = sign * (9.8 + lift - j);
      const foot = (j < 0 ? -15 : j ? 15 : -.6) + reachLength * reach;
      const footY = sign * (16 - j * 2.3 - lift * 4);
      const tip = foot + (j || -.7) * 3;
      line(c, '#17090055', 2, hip, 0, kneeX + .6, kneeY + 1.8, foot, footY + .5, tip, footY + sign * 2);
      line(c, ink, 2.05, hip, sign, kneeX, kneeY);
      line(c, '#32190f', 1.32, kneeX, kneeY, foot, footY);
      line(c, ink, .96, foot, footY, tip, footY + sign * 2);
      line(c, a.rival ? '#d47941' : '#a15f34', .56, hip, sign, kneeX, kneeY - .4, foot, footY - .4);
    }
  }
  // Rock the body above the planted tripod, not the tips on the ground.
  c.rotate(.012 * active * Math.sin(phase) + .043 * (1-active) * scan);
  stamp(c, 'ant-' + !!a.queen + '-' + !!a.rival, 58, 4, g => antShell(g, a.queen, a.rival));
  c.translate(8, 0);
  c.rotate(.38 * (sample?.turn ?? 0) + (a.load ? .025 : .17 - active*.12) * scan);
  c.translate(-8, 0);
  for (const sign of [-1, 1]) {
    const t = time * (5.1 + .59 * sign) + seed + sign * 2;
    const elbow = 8 + 1.5 * Math.cos(t);
    const probe = Math.sin(t * 1.22) * (.65 + .35 * Math.sin(t * .42));
    const tipY = sign * (elbow + (a.load ? 2.6 : 1) + 5 * probe);
    const tipX = 31 - 1.6 * probe * probe;
    line(c, ink, 1.09, 15, sign * 2.4, 21, sign * elbow, tipX, tipY);
    line(c, '#452113', 1.45, tipX, tipY, tipX + 2, tipY + Math.cos(t));
  }
  stamp(c, 'head-' + !!a.rival, 52, 4, g => head(g, a.rival));
  if (a.load) {
    c.translate(22.6, 0);
    c.rotate(.15 * active * Math.sin(phase));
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
