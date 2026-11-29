// Full-screen widget (widget list). Read-only: tap anywhere to open the app.
import { widget, event } from '@zos/ui'
import { px } from '@zos/utils'
import { push } from '@zos/router'
import { viewModel } from '../shared/streak'
import { today, loadState } from '../shared/store'
import { Canvas, D, COLOR } from '../shared/draw'

const SIZE = px(480)
const CX = Math.round(SIZE / 2)

SecondaryWidget({
  state: { canvas: null },

  build() {
    this.state.canvas = new Canvas()
    this.render()
  },

  onResume() {
    // The streak may have changed in the app, or a midnight may have passed.
    try { this.render() } catch (e) { console.log('widget render error', e) }
  },

  render() {
    const c = this.state.canvas
    c.clear()
    const vm = viewModel(loadState(today()), today())

    // Transparent-looking full-screen tap target (drawn first, under everything).
    const tap = c.add(widget.FILL_RECT, { x: 0, y: 0, w: SIZE, h: SIZE, color: COLOR.bg })
    tap.addEventListener(event.CLICK_UP, () => push({ url: 'page/index' }))

    c.ring(vm.ringProgress, vm.color, D(14), SIZE)
    c.badge(vm.badge, D(66), vm.color, CX)

    if (vm.kind === 'week') {
      c.icon('trophy', D(104), CX)
      c.text(String(vm.weeks), D(200), D(124), D(124), vm.color)
      c.text(vm.weeksLabel, D(318), D(36), D(30), COLOR.white)
    } else {
      c.icon(vm.icon, D(104), CX)
      c.text(String(vm.count), D(190), D(124), vm.count >= 1000 ? D(96) : D(124), COLOR.white)
      c.text('days', D(310), D(28), D(22), COLOR.muted)
      c.countdown(vm.countdown, D(346), CX)
    }
  },
})
