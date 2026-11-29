// Shortcut card: emoji + "12 days". Tap to open the app.
import { widget, event, align, text_style, getTextLayout, setAppWidgetSize, getAppWidgetSize } from '@zos/ui'
import { push, launchApp } from '@zos/router'
import { getPackageInfo } from '@zos/app'
import { px } from '@zos/utils'
import { viewModel } from '../shared/streak'
import { today, loadState } from '../shared/store'
import { Canvas, D, COLOR } from '../shared/draw'

const CARD_H = D(112)

AppWidget({
  state: { canvas: null },

  build() {
    try { setAppWidgetSize({ h: CARD_H }) } catch (e) {}
    this.state.canvas = new Canvas()
    this.render()
  },

  onResume() {
    try { this.render() } catch (e) { console.log('card render error', e) }
  },

  render() {
    const c = this.state.canvas
    c.clear()
    const vm = viewModel(loadState(today()), today())
    const size = getAppWidgetSize() || {}
    const w = size.w || D(400)
    const h = size.h || CARD_H
    // The card area is as wide as the screen, but getAppWidgetSize().w is the visible
    // card width. Center everything in the screen so it lines up with the other cards
    // (drawing from x = 0 pushed our card to the left on the Active 2).
    const x0 = Math.max(0, Math.round((px(480) - w) / 2))

    // No background of our own: the watch's grey card shows through, like the other cards.

    // Emoji (no tinted circle: it looked like a dark hole on the grey card).
    const circle = D(72)
    const left = x0 + D(22)
    const cy = Math.round(h / 2)
    const iconName = vm.kind === 'week' ? 'trophy' : vm.icon
    const icon = c.add(widget.IMG, { x: left + Math.round((circle - 44) / 2), y: cy - 22, src: `emoji/${iconName}_s.png` })

    // "12 days" / "2 weeks", vertically centered in the card.
    const tx = left + circle + D(16)
    const value = vm.kind === 'week' ? String(vm.weeks) : String(vm.count)
    const unit = vm.kind === 'week' ? vm.weeksLabel : 'days'
    const valueSize = D(48)
    const vw = getTextLayout(value, { text_size: valueSize, text_width: 0, wrapped: 0 }).width
    const parts = [
      c.add(widget.TEXT, {
        x: tx, y: cy - D(28), w: vw + D(4), h: D(56), text: value,
        color: vm.kind === 'week' ? vm.color : COLOR.white, text_size: valueSize,
        align_h: align.LEFT, align_v: align.CENTER_V, text_style: text_style.NONE,
      }),
      c.add(widget.TEXT, {
        x: tx + vw + D(8), y: cy - D(16), w: x0 + w - (tx + vw + D(8)), h: D(40), text: unit,
        color: 0xdcdce0, text_size: D(26),
        align_h: align.LEFT, align_v: align.CENTER_V, text_style: text_style.NONE,
      }),
      icon,
    ]

    // Invisible full-card BUTTON on top (transparent image): BUTTON's click_func is the
    // most reliable tap handler. A transparent FILL_RECT did not get taps on the watch.
    c.add(widget.BUTTON, {
      x: x0, y: 0, w, h,
      normal_src: 'tap.png', press_src: 'tap.png',
      click_func: openApp,
    })
    // Backup listeners on the visible parts.
    parts.forEach(p => {
      try { p.addEventListener(event.CLICK_DOWN, openApp) } catch (e) {}
    })
  },
})

const APP_ID = 1093847 // keep in sync with app.json

let opening = false
// launchApp opens the mini program from the card list; push() is the documented
// fallback for widgets.
function openApp() {
  if (opening) return
  opening = true
  setTimeout(() => { opening = false }, 1000)
  let appId = APP_ID
  try { appId = getPackageInfo().appId || APP_ID } catch (e) {}
  try {
    launchApp({ appId, url: 'page/index', native: false })
  } catch (e) {
    try { push({ url: 'page/index' }) } catch (e2) {}
  }
}
