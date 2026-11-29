/**
 * Streak math. Pure JS: no Zepp OS imports, so it runs (and is tested) in Node too.
 *
 * Rules
 * - Days are whole calendar days in the watch's local time, stored as a "day number"
 *   (days since 1970-01-01). The count is derived from dates, never from a midnight
 *   timer, so it is correct even if the app was not running at midnight.
 * - count = today - startDay. It goes up by 1 every local midnight.
 * - Ending a streak on day E: the streak's length is recorded, E is marked as a break
 *   day, and E becomes day 0 of the new streak (it shows 1 at the next midnight).
 * - Ending is not possible on day 0, so a 0-day streak can never overwrite "previous".
 *   This also makes a second "end" on the same day a no-op.
 * - If the clock moves backwards before the start day, the count is clamped to 0.
 */

export const STATE_VERSION = 1

/** Day number for a local calendar date (month is 1-12). */
export function dayNumber(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
}

/** Inverse of dayNumber: { year, month (1-12), day }. */
export function fromDayNumber(n) {
  const d = new Date(n * 86400000)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Nov 17" */
export function formatShortDate(n) {
  const { month, day } = fromDayNumber(n)
  return `${MONTHS[month - 1]} ${day}`
}

/** A brand-new streak that starts today at 0. */
export function createState(today) {
  return { version: STATE_VERSION, startDay: today, previous: null, longest: 0, history: [] }
}

/** Accepts whatever was stored (object or JSON string); returns a valid state or null. */
export function parseState(raw) {
  if (raw === null || raw === undefined || raw === '') return null
  let obj = raw
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw) } catch (e) { return null }
  }
  if (!obj || typeof obj !== 'object' || typeof obj.startDay !== 'number' || !isFinite(obj.startDay)) return null
  return {
    version: STATE_VERSION,
    startDay: Math.floor(obj.startDay),
    previous: typeof obj.previous === 'number' ? obj.previous : null,
    longest: typeof obj.longest === 'number' ? obj.longest : 0,
    history: Array.isArray(obj.history) ? obj.history.filter(h => h && typeof h.start === 'number' && typeof h.end === 'number') : [],
  }
}

/** Load stored state, or start a new streak today if there is none. */
export function loadOrCreate(raw, today) {
  return parseState(raw) || createState(today)
}

export function currentCount(state, today) {
  return Math.max(0, today - state.startDay)
}

export function canEnd(state, today) {
  return currentCount(state, today) > 0
}

/**
 * End the current streak today. Returns a NEW state (the input is not modified).
 * On day 0 it returns the same state object unchanged.
 */
export function endStreak(state, today) {
  const length = currentCount(state, today)
  if (length <= 0) return state
  return {
    version: STATE_VERSION,
    startDay: today,
    previous: length,
    longest: Math.max(state.longest || 0, length),
    history: state.history.concat([{ start: state.startDay, end: today, length }]),
  }
}

/** Longest streak including the one running now. */
export function longestStreak(state, today) {
  return Math.max(state.longest || 0, currentCount(state, today))
}

/* ---------------- levels & weeks ---------------- */

export const LEVELS = [
  { min: 0,   icon: 'fist',    color: 0x5ee38b, message: 'Just started' },
  { min: 1,   icon: 'seedling', color: 0x5ee38b, message: 'Just started' },
  { min: 7,   icon: 'fire',    color: 0xff8a3d, message: 'Keep going' },
  { min: 21,  icon: 'muscle',  color: 0xff5c9a, message: 'Going strong' },
  { min: 50,  icon: 'rocket',  color: 0x4da3ff, message: 'Unstoppable' },
  { min: 100, icon: 'gem',     color: 0x4fe3d8, message: 'Legendary' },
  { min: 365, icon: 'crown',   color: 0xb98cff, message: 'Royalty' },
]

export const GOLD = 0xffc94d
export const SAD = 0x8fa6c7

export function levelFor(count) {
  let level = LEVELS[0]
  for (const l of LEVELS) if (count >= l.min) level = l
  return level
}

/** Weekly progress: the ring fills over 7 days and is full on every 7th day. */
export function weekInfo(count) {
  const isWeekDay = count > 0 && count % 7 === 0
  const daysIntoWeek = count % 7
  return {
    isWeekDay,
    weeks: Math.floor(count / 7),
    progress: isWeekDay ? 1 : daysIntoWeek / 7,
    daysLeft: 7 - daysIntoWeek,
    nextWeek: Math.floor(count / 7) + 1,
  }
}

export const weeksLabel = weeks => (weeks === 1 ? 'week' : 'weeks')

/** "2 days to week 2" (the trophy icon is drawn separately). */
export function countdownText(count) {
  const w = weekInfo(count)
  return `${w.daysLeft} ${w.daysLeft === 1 ? 'day' : 'days'} to week ${w.nextWeek}`
}

/**
 * Everything a screen needs to draw itself.
 * mode: 'normal' | 'confirm'
 */
export function viewModel(state, today, mode = 'normal') {
  const count = currentCount(state, today)
  const week = weekInfo(count)
  const level = levelFor(count)
  const confirm = mode === 'confirm' && count > 0

  if (confirm) {
    return {
      kind: 'confirm', count, icon: 'sad', color: SAD,
      badge: `End ${count} days?`,
      subtitle: 'days',
      ringProgress: 1, countdown: null, canEnd: true,
    }
  }
  if (week.isWeekDay) {
    return {
      kind: 'week', count, icon: 'trophy', color: GOLD,
      badge: 'Congratulations',
      weeks: week.weeks, weeksLabel: weeksLabel(week.weeks),
      ringProgress: 1, countdown: null, canEnd: true,
    }
  }
  return {
    kind: count === 0 ? 'fresh' : 'normal', count, icon: level.icon, color: level.color,
    badge: level.message,
    subtitle: 'days',
    ringProgress: week.progress, countdown: countdownText(count), canEnd: count > 0,
  }
}
