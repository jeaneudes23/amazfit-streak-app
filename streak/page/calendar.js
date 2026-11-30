// Calendar: one month at a time. Opened by swiping up on the main screen;
// swipe right (the watch's normal back gesture) returns. ‹ › change the month.
import { widget, align, text_style, getTextLayout } from '@zos/ui'
import { px } from '@zos/utils'
import { GOLD } from '../shared/streak'
import { monthView, monthOf, shiftMonth, summaryText } from '../shared/calendar'
import { today, loadState } from '../shared/store'
import { Canvas, D, COLOR } from '../shared/draw'

const SIZE = px(480)
const CX = Math.round(SIZE / 2)
const BROKE = 0xff4d4f
const PAST = 0x2a2a30
const GRID_LEFT = 82   // mockup px (see design/calendar.html)
const GRID_W = 302
const ROW_H = 40
const CELL = 33

const DAY_STYLE = {
  before: { bg: null, fg: 0x2a2a2e },
  future: { bg: null, fg: 0x3a3a3f },
  none: { bg: null, fg: 0x3a3a3f },
  past: { bg: PAST, fg: 0xb4b4bc },
  break: { bg: BROKE, fg: 0xffffff },
  current: { bg: null, fg: 0x1a0d00 }, // bg = current level color
}

Page({
  state: { canvas: null, streak: null, day: 0, year: 0, month: 0 },

  build() {
    const g = getApp()._options.globalData
    g.calendarOpen = true // the main screen ignores swipe-up while this is open
    this.state.canvas = new Canvas()
    this.state.day = today()
    this.state.streak = loadState(this.state.day)
    const m = monthOf(this.state.day)
    this.state.year = m.year
    this.state.month = m.month
    this.render()
  },

  onDestroy() {
    try { getApp()._options.globalData.calendarOpen = false } catch (e) {}
  },

  go(delta) {
    const m = shiftMonth(this.state.year, this.state.month, delta)
    this.state.year = m.year
    this.state.month = m.month
    this.render()
  },

  render() {
    const c = this.state.canvas
    c.clear()
    const v = monthView(this.state.streak, this.state.day, this.state.year, this.state.month)
    const six = v.rows === 6
    const gridTop = D(six ? 104 : 110)

    // Title with ‹ › buttons beside it.
    const titleSize = D(21)
    const tw = getTextLayout(v.title, { text_size: titleSize, text_width: 0, wrapped: 0 }).width
    c.text(v.title, D(40), D(36), titleSize, COLOR.white)
    const btnW = D(44)
    const arrow = (label, x, enabled, delta) => c.add(widget.BUTTON, {
      x, y: D(36), w: btnW, h: D(44), radius: D(22),
      normal_color: 0x000000, press_color: enabled ? 0x1a1a1d : 0x000000,
      text: label, color: enabled ? 0xc9c9d0 : 0x2e2e33, text_size: D(26),
      click_func: () => { if (enabled) this.go(delta) },
    })
    arrow('‹', CX - Math.round(tw / 2) - btnW - D(2), v.canPrev, -1)
    arrow('›', CX + Math.round(tw / 2) + D(2), v.canNext, 1)

    // Weekday header.
    const colW = D(GRID_W) / 7
    const left = D(GRID_LEFT)
    ;['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => {
      c.text(d, gridTop - D(24), D(18), D(13), 0x6b6b73, Math.round(left + i * colW), Math.round(colW))
    })

    // Day cells.
    const cell = D(CELL)
    v.cells.forEach((day, i) => {
      const slot = v.lead + i
      const cx = Math.round(left + (slot % 7) * colW + colW / 2)
      const cy = gridTop + Math.floor(slot / 7) * D(ROW_H) + Math.round(D(ROW_H) / 2)
      const x = cx - Math.round(cell / 2)
      const y = cy - Math.round(cell / 2)
      const st = DAY_STYLE[day.kind]
      const bg = day.kind === 'current' ? v.color : st.bg
      if (day.today) {
        const r = cell + D(8)
        c.add(widget.FILL_RECT, { x: cx - Math.round(r / 2), y: cy - Math.round(r / 2), w: r, h: r, radius: Math.round(r / 2), color: 0xffffff })
        const r2 = cell + D(4)
        c.add(widget.FILL_RECT, { x: cx - Math.round(r2 / 2), y: cy - Math.round(r2 / 2), w: r2, h: r2, radius: Math.round(r2 / 2), color: 0x000000 })
      }
      if (bg !== null) c.add(widget.FILL_RECT, { x, y, w: cell, h: cell, radius: Math.round(cell / 2), color: bg })
      c.text(String(day.day), y, cell, D(15), st.fg, x, cell)
      if (day.week) {
        const d = D(6)
        c.add(widget.FILL_RECT, { x: cx - Math.round(d / 2), y: y + cell - Math.round(d / 2), w: d, h: d, radius: Math.round(d / 2), color: GOLD })
      }
    })

    // Summary and legend.
    c.text(summaryText(v.summary), D(six ? 352 : 330), D(24), D(17), 0xdcdce0)
    this.legend([[v.color, 'Current'], [0x3a3a42, 'Past'], [BROKE, 'Broke']], D(six ? 380 : 362))
    this.legend([[GOLD, 'Week'], [null, 'Today']], D(six ? 400 : 382))
  },

  /** A centered row of colored dots with labels. null color = white ring (today). */
  legend(items, y) {
    const c = this.state.canvas
    const size = D(13)
    const dot = D(10)
    const gap = D(5)
    const spacing = D(14)
    const widths = items.map(([, label]) => getTextLayout(label, { text_size: size, text_width: 0, wrapped: 0 }).width)
    const total = widths.reduce((a, w) => a + dot + gap + w, 0) + spacing * (items.length - 1)
    let x = CX - Math.round(total / 2)
    const h = D(18)
    items.forEach(([color, label], i) => {
      const dy = y + Math.round((h - dot) / 2)
      if (color === null) {
        c.add(widget.FILL_RECT, { x, y: dy, w: dot, h: dot, radius: Math.round(dot / 2), color: 0xffffff })
        const inner = dot - D(4)
        c.add(widget.FILL_RECT, { x: x + D(2), y: dy + D(2), w: inner, h: inner, radius: Math.round(inner / 2), color: 0x000000 })
      } else {
        c.add(widget.FILL_RECT, { x, y: dy, w: dot, h: dot, radius: Math.round(dot / 2), color })
      }
      x += dot + gap
      c.add(widget.TEXT, {
        x, y, w: widths[i] + D(2), h, text: label, color: COLOR.muted, text_size: size,
        align_h: align.LEFT, align_v: align.CENTER_V, text_style: text_style.NONE,
      })
      x += widths[i] + spacing
    })
  },
})
