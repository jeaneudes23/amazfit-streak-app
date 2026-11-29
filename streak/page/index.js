import { widget } from '@zos/ui'
import { px } from '@zos/utils'
import { Vibrator, VIBRATOR_SCENE_SHORT_LIGHT, VIBRATOR_SCENE_SHORT_MIDDLE } from '@zos/sensor'
import { viewModel, endStreak, canEnd } from '../shared/streak'
import { today, loadState, saveState } from '../shared/store'
import { Canvas, D, COLOR, tint, setArcProgress } from '../shared/draw'

const SIZE = px(480) // full round screen (466 on the Active 2)
const CX = Math.round(SIZE / 2)
const CONFIRM_MS = 3000

Page({
  state: {
    canvas: null,
    day: 0,
    streak: null,
    mode: 'normal',
    confirmTimer: null,
    drainTimer: null,
    dayTimer: null,
    ring: null,
    vibrator: null,
  },

  build() {
    this.state.canvas = new Canvas()
    this.state.vibrator = new Vibrator()
    this.refresh()
    // Pick up midnight while the app is open: the count is derived from the date.
    this.state.dayTimer = setInterval(() => {
      if (today() !== this.state.day) this.refresh()
    }, 30000)
  },

  onDestroy() {
    this.cancelConfirm()
    if (this.state.dayTimer) clearInterval(this.state.dayTimer)
    try { this.state.vibrator && this.state.vibrator.stop() } catch (e) {}
  },

  refresh() {
    this.state.day = today()
    this.state.streak = loadState(this.state.day)
    this.render()
  },

  buzz(mode) {
    try { this.state.vibrator.start({ mode }) } catch (e) {}
  },

  onEndTap() {
    const { streak, day } = this.state
    if (!canEnd(streak, day)) return
    if (this.state.mode !== 'confirm') {
      // First tap: sad confirmation state, a soft buzz, and the ring drains for 3 s.
      this.state.mode = 'confirm'
      this.buzz(VIBRATOR_SCENE_SHORT_LIGHT)
      this.render()
      const started = Date.now()
      this.state.drainTimer = setInterval(() => {
        setArcProgress(this.state.ring, 1 - (Date.now() - started) / CONFIRM_MS)
      }, 100)
      this.state.confirmTimer = setTimeout(() => {
        this.cancelConfirm()
        this.render()
      }, CONFIRM_MS)
      return
    }
    // Second tap within 3 s: end it.
    this.cancelConfirm()
    this.state.streak = endStreak(streak, day)
    saveState(this.state.streak)
    this.buzz(VIBRATOR_SCENE_SHORT_MIDDLE)
    this.render()
  },

  cancelConfirm() {
    this.state.mode = 'normal'
    if (this.state.confirmTimer) { clearTimeout(this.state.confirmTimer); this.state.confirmTimer = null }
    if (this.state.drainTimer) { clearInterval(this.state.drainTimer); this.state.drainTimer = null }
  },

  render() {
    const c = this.state.canvas
    c.clear()
    const vm = viewModel(this.state.streak, this.state.day, this.state.mode)

    this.state.ring = c.ring(vm.ringProgress, vm.color, D(10), SIZE)
    c.badge(vm.badge, D(60), vm.color, CX)

    if (vm.kind === 'week') {
      // Every 7th day: Congratulations · 🏆 · N weeks
      c.icon('trophy', D(96), CX)
      c.text(String(vm.weeks), D(184), D(124), D(124), vm.color)
      c.text(vm.weeksLabel, D(306), D(36), D(28), COLOR.white)
    } else {
      c.icon(vm.icon, D(94), CX)
      const countSize = vm.count >= 1000 ? D(100) : D(128)
      // In the sad confirmation the count fades (70% of the sad blue).
      c.text(String(vm.count), D(178), D(128), countSize, vm.kind === 'confirm' ? tint(vm.color, 0.7) : COLOR.white)
      c.text(vm.subtitle, D(302), D(28), D(21), COLOR.muted)
      if (vm.countdown) c.countdown(vm.countdown, D(332), CX)
    }

    this.button(vm)
  },

  button(vm) {
    const c = this.state.canvas
    if (vm.kind === 'confirm') {
      const w = D(210)
      c.add(widget.BUTTON, {
        x: CX - Math.round(w / 2), y: D(358), w, h: D(52), radius: D(26),
        normal_color: vm.color, press_color: COLOR.muted,
        text: 'Tap again to end', color: COLOR.sadText, text_size: D(21),
        click_func: () => this.onEndTap(),
      })
    } else if (!vm.canEnd) {
      const w = D(210)
      c.add(widget.BUTTON, {
        x: CX - Math.round(w / 2), y: D(366), w, h: D(50), radius: D(25),
        normal_color: COLOR.disabledBg, press_color: COLOR.disabledBg,
        text: 'Nothing to end yet', color: COLOR.disabled, text_size: D(18),
        click_func: () => {},
      })
    } else {
      const w = D(200)
      c.add(widget.BUTTON, {
        x: CX - Math.round(w / 2), y: D(366), w, h: D(50), radius: D(25),
        normal_color: COLOR.surface, press_color: COLOR.surfacePressed,
        text: 'End streak', color: COLOR.endText, text_size: D(21),
        click_func: () => this.onEndTap(),
      })
    }
  },
})
