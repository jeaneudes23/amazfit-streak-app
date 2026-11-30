/**
 * Calendar month model. Pure JS (no Zepp imports), tested in Node.
 * Built only from data the app already stores: the current streak's start day and
 * the start/end of every ended streak.
 */
import { dayNumber, fromDayNumber, currentCount, longestStreak, levelFor } from './streak.js'

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

/** First day there is data for (the first streak's start). */
export function firstDataDay(state) {
  return state.history.length ? Math.min(state.history[0].start, state.startDay) : state.startDay
}

export function monthOf(day) {
  const { year, month } = fromDayNumber(day)
  return { year, month }
}

export function shiftMonth(year, month, delta) {
  const i = year * 12 + (month - 1) + delta
  return { year: Math.floor(i / 12), month: (i % 12) + 1 }
}

const monthIndex = (y, m) => y * 12 + (m - 1)

/** Start day of the streak that day `d` belongs to, or null. */
function streakStartFor(state, d, today) {
  if (d >= state.startDay && d <= today) return state.startDay
  for (const h of state.history) if (d >= h.start && d < h.end) return h.start
  return null
}

/**
 * kind per day:
 *  'before'  before the first data day (no data)
 *  'future'  after today
 *  'break'   a day a streak was ended (also day 0 of the next one)
 *  'current' part of the running streak
 *  'past'    part of an ended streak
 *  'none'    no data (should not happen between first day and today)
 * week: true on every 7th day of the streak it belongs to (the 🏆 days).
 */
export function monthView(state, today, year, month) {
  const first = dayNumber(year, month, 1)
  const days = dayNumber(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1) - first
  const lead = new Date(first * 86400000).getUTCDay() // 0 = Sunday
  const firstDay = firstDataDay(state)
  const breaks = new Set(state.history.map(h => h.end))

  const cells = []
  for (let i = 0; i < days; i++) {
    const d = first + i
    let kind
    if (d < firstDay) kind = 'before'
    else if (d > today) kind = 'future'
    else if (breaks.has(d)) kind = 'break'
    else if (d >= state.startDay) kind = 'current'
    else if (state.history.some(h => d >= h.start && d < h.end)) kind = 'past'
    else kind = 'none'
    const s = kind === 'future' || kind === 'before' ? null : streakStartFor(state, d, today)
    cells.push({ day: i + 1, kind, today: d === today, week: s !== null && d > s && (d - s) % 7 === 0 })
  }

  const here = monthIndex(year, month)
  const firstM = monthOf(firstDay)
  const todayM = monthOf(today)
  const count = currentCount(state, today)
  return {
    year, month,
    title: `${MONTH_NAMES[month - 1]} ${year}`,
    lead,
    rows: Math.ceil((lead + days) / 7),
    cells,
    canPrev: here > monthIndex(firstM.year, firstM.month),
    canNext: here < monthIndex(todayM.year, todayM.month),
    color: levelFor(count).color,
    summary: { now: count, best: longestStreak(state, today), breaks: state.history.length },
  }
}

/** "12 now · 39 best · 1 break" */
export function summaryText(summary) {
  const b = summary.breaks
  return `${summary.now} now · ${summary.best} best · ${b} ${b === 1 ? 'break' : 'breaks'}`
}
