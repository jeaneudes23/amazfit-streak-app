// Small drawing helpers shared by the page, the widget and the shortcut card.
// Positions are written in "mockup pixels" (the 466px design in design/mockups.html)
// and converted with D(), which goes through px() and the 480 designWidth.
import { createWidget, deleteWidget, widget, prop, align, text_style, getTextLayout } from '@zos/ui'
import { px } from '@zos/utils'

export const MOCK_WIDTH = 466
export const D = v => px(Math.round((v * 480) / MOCK_WIDTH))

export const COLOR = {
  bg: 0x000000,
  surface: 0x1a1a1d,
  surfacePressed: 0x2a2a2e,
  track: 0x1c1c1f,
  white: 0xffffff,
  muted: 0x8b8b93,
  faint: 0x6b6b73,
  endText: 0xff6b6b,
  sadText: 0x0d1420,
  disabled: 0x77777f,
  disabledBg: 0x111113,
}

/** Mix a color over black, like a CSS color at `alpha` opacity on a black background. */
export function tint(color, alpha = 0.13) {
  const r = Math.round(((color >> 16) & 0xff) * alpha)
  const g = Math.round(((color >> 8) & 0xff) * alpha)
  const b = Math.round((color & 0xff) * alpha)
  return (r << 16) | (g << 8) | b
}

/** Keeps track of created widgets so a screen can be cleared and redrawn. */
export class Canvas {
  constructor() { this.items = [] }
  add(type, opts) {
    const w = createWidget(type, opts)
    this.items.push(w)
    return w
  }
  clear() {
    this.items.forEach(w => { try { deleteWidget(w) } catch (e) {} })
    this.items = []
  }

  /** Centered single-line text across width `w` starting at x. Values in device px. */
  text(text, y, h, size, color, x = 0, w = px(480)) {
    return this.add(widget.TEXT, {
      x, y, w, h, text, color, text_size: size,
      align_h: align.CENTER_H, align_v: align.CENTER_V, text_style: text_style.NONE,
    })
  }

  /** Full ring track plus a progress arc (0..1), starting at 12 o'clock. */
  ring(progress, color, lineWidth, size) {
    const inset = D(5) + Math.round(lineWidth / 2)
    const box = { x: inset, y: inset, w: size - 2 * inset, h: size - 2 * inset, line_width: lineWidth }
    this.add(widget.ARC, { ...box, start_angle: -90, end_angle: 270, color: COLOR.track })
    if (progress <= 0) return null
    const arc = this.add(widget.ARC, { ...box, start_angle: -90, end_angle: -90 + Math.round(360 * Math.min(1, progress)), color })
    return { arc, box }
  }

  /** Pill-shaped badge with colored text on a tinted background, centered at `cx`. */
  badge(text, y, color, cx, size = D(17)) {
    const tw = getTextLayout(text, { text_size: size, text_width: 0, wrapped: 0 }).width
    const h = D(32)
    const w = tw + D(32)
    this.add(widget.FILL_RECT, { x: cx - Math.round(w / 2), y, w, h, radius: Math.round(h / 2), color: tint(color) })
    this.text(text, y, h, size, color, cx - Math.round(w / 2), w)
  }

  /** "2 days to week 2 🏆" — text plus the small trophy image, centered at `cx`. */
  countdown(text, y, cx) {
    const size = D(16)
    const icon = D(22)
    const gap = D(6)
    const tw = getTextLayout(text, { text_size: size, text_width: 0, wrapped: 0 }).width
    const x = cx - Math.round((tw + gap + icon) / 2)
    this.text(text, y, D(22), size, COLOR.faint, x, tw + D(2))
    this.add(widget.IMG, { x: x + tw + gap, y: y + Math.round((D(22) - icon) / 2), src: 'emoji/trophy_xs.png' })
  }

  /** 96px emoji icon centered at `cx`. */
  icon(name, y, cx, size = 96, suffix = '') {
    return this.add(widget.IMG, { x: cx - Math.round(size / 2), y, src: `emoji/${name}${suffix}.png` })
  }
}

/** Update a ring created by Canvas.ring(); `ring` is its { arc, box } return value. */
export function setArcProgress(ring, progress) {
  if (!ring) return
  const end = -90 + Math.round(360 * Math.max(0, Math.min(1, progress)))
  ring.arc.setProperty(prop.MORE, { ...ring.box, start_angle: -90, end_angle: end })
}
