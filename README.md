# Game Radio

Sports radio on your phone, with a flagship station for every NFL, MLB and NBA team and every
Big Ten and SEC football program. Filter buttons narrow the list to one league.
WEEI 93.7 and 98.5 The Sports Hub always stay on top. Next come stations carrying a live game
(or one starting within 30 minutes), closest to
Boston first. Games later today come next, then every other station by distance. Includes a
sleep timer.

## Using it on a phone

1. Deploy the repository to Vercel (or any host that runs the `api/` folder as serverless
   functions) and open its address in Safari or Chrome on the phone.
2. Tap **Share → Add to Home Screen** for a full-screen app.
3. Tap a station to play it. Audio keeps playing with the screen locked, and the lock screen
   shows the station and the score.
4. Tap **Sleep** to turn the radio off after 15 min – 2 hours, a custom number of minutes, or
   **when this game ends** (shown while a game is on). The last 20 seconds fade out where the
   phone allows it.

## How it works

- **Live games**: ESPN's public scoreboard for the NFL, MLB, NBA, college football (all FBS
  games, so bowls and the playoff count), plus NHL and MLS for the Boston teams, is checked every minute. A station is live when one of its teams is playing.
- **Streams**: most stations use a direct stream listed under `STREAMS` in `stations.js`. For the rest,
  `api/stream.js` asks TuneIn, and only accepts an English station whose call letters and dial match. If
  neither works, the page tries radio-browser.info with the same rule, and otherwise plays nothing. Tap **⋯** on a station to open it on TuneIn or paste your own stream address.
- **Order**: Boston, then ESPN Radio's national games, then out-of-town pro games, which are labeled because
  the team's station may block them. Distance is measured from Boston; the phone's location is never requested.
- **Blackouts**: some leagues replace game broadcasts on internet streams outside the team's home
  area, so a station can play other programming instead of the game.

## Changing stations or teams

Everything is in `stations.js`, one line per station: name, dial position, city (for distance to
Boston), the teams whose games it carries, and what to search for on TuneIn. Lines marked
`check` were the least certain team-to-station matches when the list was made.
