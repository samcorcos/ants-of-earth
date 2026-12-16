import { yardGround } from './yard.js'

let chart, chartGround
const tau = Math.PI * 2

// Downsample the same baked ground the player walks on. All discoveries are
// drawn separately each frame so replaying a seed cannot reveal a hidden nest.
function bake(ground, w, h) {
  chart = document.createElement('canvas')
  chart.width = w
  chart.height = h
  chartGround = ground
  const g = chart.getContext('2d')
  g.scale(w / 3200, h / 2200)
  g.imageSmoothingQuality = 'high'
  g.drawImage(ground, 0, 0, 3200, 2200)
  g.resetTransform()

  // Compress highlights and give vegetation a darker olive wash.
  const pixels = g.getImageData(0, 0, w, h)
  const d = pixels.data
  for (let i = 0; i < d.length; i += 4) {
    const l = d[i] * 0.4 + d[i+1] * 0.5 + d[i+2] * 0.1
    const green = Math.min(1, Math.max(0, (d[i+1] - d[i] + 39) / 42))
    d[i] = 26 + l * 0.85 - green * 50
    d[i+1] = 35 + l * 0.58 + green * 5
    d[i+2] = 19 + l * 0.35 + green * 15
  }
  g.putImageData(pixels, 0, 0)
}

export function drawMap(canvas, s, view) {
  const {width:w, height:h} = canvas
  const sx = w/3200, sy = h/2200
  // The first live frame can show the sketch. Refresh the moment the full
  // raster arrives, even while we stay in the same yard.
  const ground = yardGround(s, true)
  if (!chart || chartGround !== ground || chart.width !== w || chart.height !== h) bake(ground, w, h)
  const g = canvas.getContext('2d')
  g.save()
  g.drawImage(chart, 0, 0)
  const x = view.x*sx, y = view.y*sy, cw = view.w*sx, ch = view.h*sy
  g.fillStyle = '#101c1759'
  g.beginPath()
  g.rect(0,0,w,h)
  g.rect(x,y,cw,ch)
  g.fill('evenodd')
  g.lineWidth = 5
  g.strokeStyle = '#16140760'
  g.strokeRect(x,y,cw,ch)
  g.lineWidth = 2.5
  g.strokeStyle = '#fffdf5ed'
  g.strokeRect(x,y,cw,ch)

  function mark(p, radius, color, shape='dot') {
    g.save()
    g.translate(p.x*sx,p.y*sy)
    g.beginPath()
    if (shape === 'diamond') {
      g.rotate(Math.PI/4)
      g.rect(-radius,-radius,radius*2,radius*2)
    } else g.arc(0,0,radius,0,tau)
    g.strokeStyle = '#201e12'
    g.lineWidth = 3.6
    g.stroke()
    g.fillStyle = color
    g.fill()
    g.restore()
  }
  for (const food of s.foods) {
    if (food.seen && food.amount > 0) mark(food, 4.5, food.kind === 'sugar' ? '#ffac65' : '#acdebc','diamond')
  }
  if (s.rival.seen) mark(s.rival, 7, '#ff7254','diamond')
  mark(s.home, 10, '#fff6db')
  mark(s.home, 5, '#45321d')
  for (const a of s.ants) {
    if (a.id === s.player || a.inside || (a.rival && !a.visible)) continue
    mark(a, 3.6, a.rival ? '#ff7254' : '#fff6db')
  }
  const player = s.ants.find(a => a.id === s.player)
  if (player) {
    const p = player.inside ? s.home : player
    const wave = (1 - Math.cos(s.time * 4)) / 2
    g.beginPath()
    g.arc(p.x*sx,p.y*sy,11 + 6*wave,0,tau)
    g.lineWidth = 2.7
    g.strokeStyle = '#ffdb69'
    g.globalAlpha = 1 - wave * 0.65
    g.stroke()
    g.globalAlpha = 1
    mark(p, 6, '#ffca36')
  }
  g.restore()
}
