// Zepp OS glue: today's date and persistent state.
// localStorage belongs to this mini program, so the app page, the widget and the
// shortcut card all read and write the same data.
import { localStorage } from '@zos/storage'
import { Time } from '@zos/sensor'
import { dayNumber, loadOrCreate } from './streak'

const KEY = 'streak_state'

/** Today's local calendar day as a day number. */
export function today() {
  const t = new Time()
  return dayNumber(t.getFullYear(), t.getMonth(), t.getDate())
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state))
}

/** Loads the streak; on first use it starts a new one today at 0 and saves it. */
export function loadState(day) {
  const raw = localStorage.getItem(KEY, null)
  const state = loadOrCreate(raw, day)
  if (!raw) saveState(state)
  return state
}
