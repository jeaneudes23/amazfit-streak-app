// Draws the main-screen emoji and plays its code-driven motion (shared/motion.js).
// Only the existing icon is moved/rotated/faded, plus a few tiny extras; the timer
// runs for about a second per play and is then cleared.
import { widget, prop, event } from '@zos/ui'
import { px } from '@zos/utils'
import { MOTIONS, MOTION_FPS, FX_POOL, sample } from './motion'
import { D } from './draw'

const ICON = 96 // design size of the emoji images

/**
 * @param canvas  Canvas from shared/draw (widgets are cleaned up with it)
 * @param name    icon name (emoji/<name>.png)
 * @param cx      horizontal center (device px)
 * @param top     top of the icon (device px)
 * @returns { play(), stop() }
 */
export function createAnimatedIcon(canvas, name, cx, top) {
  const size = px(ICON)
  const margin = px(28) // room so a rotated icon is not cut off by its own box
  const motion = MOTIONS[name]
  const pivot = motion ? motion.pivot : [ICON / 2, ICON / 2]
  const base = {
    x: cx - Math.round(size / 2) - margin,
    y: top - margin,
    w: size + 2 * margin,
    h: size + 2 * margin,
    pos_x: margin,
    pos_y: margin,
    center_x: margin + D(pivot[0]),
    center_y: margin + D(pivot[1]),
  }
  const img = canvas.add(widget.IMG, { ...base, angle: 0, src: `emoji/${name}.png` })
  const centerX = cx
  const centerY = top + Math.round(size / 2)

  let timer = null
  let extras = null
  let lastAlpha = 255

  function setPose(s) {
    try {
      img.setProperty(prop.MORE, { ...base, x: base.x + D(s.dx), y: base.y + D(s.dy), angle: Math.round(s.rot * 10) / 10 })
      const a = Math.round(s.alpha * 255)
      if (a !== lastAlpha) { img.setAlpha(a); lastAlpha = a }
    } catch (e) {}
  }

  function makeExtras() {
    const pool = { sparkle: [], tear: [], dot: [] }
    const used = {}
    ;(function scan() {
      // Create only the kinds this motion uses.
      for (let i = 0; i <= 20; i++) {
        sample(name, i / 20).fx.forEach(p => { used[p.kind] = true })
      }
    })()
    if (used.sparkle) for (let i = 0; i < FX_POOL.sparkle; i++) pool.sparkle.push(canvas.add(widget.IMG, { x: 0, y: 0, src: 'fx/sparkle.png' }))
    if (used.tear) for (let i = 0; i < FX_POOL.tear; i++) pool.tear.push(canvas.add(widget.IMG, { x: 0, y: 0, src: 'fx/tear.png' }))
    if (used.dot) for (let i = 0; i < FX_POOL.dot; i++) pool.dot.push(canvas.add(widget.FILL_RECT, { x: 0, y: 0, w: 2, h: 2, radius: 1, color: 0 }))
    Object.values(pool).forEach(list => list.forEach(w => hide(w)))
    return pool
  }

  function hide(w) { try { w.setProperty(prop.VISIBLE, false) } catch (e) {} }

  function drawExtras(fx) {
    if (!extras) return
    const next = { sparkle: 0, tear: 0, dot: 0 }
    fx.forEach(p => {
      const list = extras[p.kind]
      const w = list && list[next[p.kind]++]
      if (!w) return
      const x = centerX + D(p.x)
      const y = centerY + D(p.y)
      try {
        if (p.kind === 'dot') {
          const d = D(p.size)
          w.setProperty(prop.MORE, { x: x - Math.round(d / 2), y: y - Math.round(d / 2), w: d, h: d, radius: Math.round(d / 2), color: p.color })
        } else {
          const half = p.kind === 'sparkle' ? px(12) : px(6)
          const halfH = p.kind === 'sparkle' ? px(12) : px(8)
          w.setProperty(prop.MORE, { x: x - half, y: y - halfH })
        }
        w.setProperty(prop.VISIBLE, true)
        w.setAlpha(Math.round(p.alpha * 255))
      } catch (e) {}
    })
    // Hide the ones not used this step.
    Object.keys(extras).forEach(k => extras[k].slice(next[k]).forEach(hide))
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null }
    setPose({ dx: 0, dy: 0, rot: 0, alpha: 1 })
    if (extras) Object.values(extras).forEach(list => list.forEach(hide))
  }

  function play() {
    if (!motion) return
    if (timer) clearInterval(timer)
    if (!extras) extras = makeExtras()
    const start = Date.now()
    const durMs = motion.dur * 1000
    const step = () => {
      const t = (Date.now() - start) / durMs
      if (t >= 1) { stop(); return }
      const s = sample(name, t)
      setPose(s)
      drawExtras(s.fx)
    }
    step()
    timer = setInterval(step, Math.round(1000 / MOTION_FPS))
  }

  img.addEventListener(event.CLICK_DOWN, play)
  return { play, stop }
}
