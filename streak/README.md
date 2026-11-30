# Streak

A single daily streak for the Amazfit Active 2 (Zepp OS, API 3.0). The count goes up by 1 every midnight. The only action is **End streak** (tap twice). Every 7th day shows a 🏆 "Congratulations · x weeks" screen. It comes with a full-screen widget and a shortcut card.

Design: [`../design/mockups.html`](../design/mockups.html)

## Project layout

| Path | What it is |
|---|---|
| `app.json` | configVersion v3, API 3.0, one round target (`st: "r"`, `dw: 480`), designWidth 480 |
| `page/index.js` | Main screen: ring, badge, emoji, count, countdown, End button, sad confirm state. Swipe up opens the calendar |
| `page/calendar.js` | Calendar: one month at a time, ‹ › to change month, swipe right to go back |
| `secondary-widget/index.js` | Full-screen widget (read-only, tap opens the app) |
| `app-widget/index.js` | Shortcut card (tap opens the app) |
| `shared/streak.js` | **Pure streak logic** with no Zepp imports (dates, end rules, levels, weeks) |
| `shared/store.js` | Today's date (`@zos/sensor` Time) and `localStorage` from `@zos/storage` |
| `shared/draw.js` | Drawing helpers. Layout numbers are in mockup px, converted with `px()` |
| `shared/calendar.js` | **Pure calendar model**: day kinds (current, past, break, future), week marks, now/best/breaks |
| `shared/motion.js` | **Pure icon animations**: 9 short motions (move, rotate, fade, plus sparkles, tear, confetti) |
| `shared/icon-anim.js` | Plays a motion on the main-screen icon at 30 fps when it appears or is tapped |
| `assets/default.r/` | App icon, widget preview, emoji PNGs (plan B for emoji, always used), `fx/` sparkle and tear |
| `tools/make-icons.mjs` | Re-renders the PNGs with headless Chrome/Edge |
| `test/*.test.mjs` | Unit tests for the streak logic and the animations |

## Rules

- The count is the number of whole local days since the start day. It's calculated from dates, so it's correct even if nothing ran at midnight.
- Ending on day E records the streak (previous, longest, history), marks E as the break day, and makes E day 0 of the new streak. It shows 1 at the next midnight.
- You can't end a streak on day 0, so ending twice on the same day does nothing.
- Data lives under one `localStorage` key (`streak_state`) shared by the app, the widget and the card. Each finished streak's dates are saved, which is what the calendar shows.

## Develop

```powershell
npm install
npm test
zeus build
```

## Install on the watch (Zeus preview + QR code)

1. **Phone: turn on Developer Mode in the Zepp app.**
   - Open **Profile**.
   - If you don't see **Developer Mode**, open **Profile → Settings → About** and tap the Zepp logo 7 times.
   - Then open **Profile → Developer Mode**. On some app versions it's at the bottom of your watch's device page.
2. **Make sure the watch is connected** to the Zepp app and the phone is online.
3. **PC: start a preview build.** In this folder (`streak`), run:
   ```powershell
   zeus preview
   ```
   You're already logged in. If it asks, run `zeus login` first. When it asks for a target or device, pick the **Amazfit Active 2 (round, 466×466)**. A QR code appears in the terminal.
4. **Phone: scan it.** In **Developer Mode**, tap **Scan** and scan the QR code. The Zepp app downloads the package and installs it on the watch. Keep the watch close to the phone until it's done.
5. **Open it.** On the watch, open the app list and tap **Streak**. The first launch starts your streak at 0 today.

If `zeus preview` rejects the app ID, create an app on the Zepp Open Platform (console.zepp.com). Then put the app ID it gives you into `app.json` → `app.appId` and run the command again.

## Add the widget and the shortcut card

- **Widget (full screen):** on the watch, open the widget list from the watch face (swipe toward it), scroll to the end, tap **Edit** / **+**, and add **Streak**. You can also do this in the Zepp app on your watch's page, under the **Widgets** section.
- **Shortcut card:** open the shortcut-card list from the watch face, scroll to the end, tap **Edit** / **+**, and add **Streak**. In the Zepp app it's under **Shortcut cards**.
- Tap either one to open the app.

Exact menu names vary a little between Zepp OS and Zepp app versions.
