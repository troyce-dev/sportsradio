# Game Radio

Local sports radio on your phone. Stations are listed closest to Boston first, and any
station carrying a live game (or one starting within 30 minutes) jumps to the top with the
score and inning/period. Includes a sleep timer.

## Using it on a phone

1. Host the repository on any static web host (for example GitHub Pages) and open
   its address in Safari or Chrome on the phone.
2. Tap **Share → Add to Home Screen** for a full-screen app.
3. Tap a station to play it. Audio keeps playing with the screen locked, and the lock screen
   shows the station and the score.
4. Tap **Sleep** to turn the radio off after 15 min – 2 hours, a custom number of minutes, or
   **when this game ends** (shown while a game is on). The last 20 seconds fade out where the
   phone allows it.

## How it works

- **Live games**: ESPN's public scoreboard for the NFL, NBA, NHL, MLB and MLS is checked every
  minute. A station is "live" when one of its teams (in `stations.js`) is playing.
- **Streams**: each station's stream address is looked up on radio-browser.info (a free public
  directory) and remembered for a week. If one doesn't play, tap **⋯** on the station to paste a
  stream address of your own or open the station's own player.
- **Blackouts**: some leagues block game broadcasts on internet streams outside the team's home
  area, so a game can be on the radio but replaced on the stream.

## Changing stations or teams

Everything is in `stations.js`: name, dial position, city coordinates (for distance to Boston),
the teams whose games it carries, and the search name for its stream. Add a line to add a station.
