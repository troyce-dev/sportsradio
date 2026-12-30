// Game Radio: sports stations sorted by distance to Boston, with stations
// carrying a live game moved to the top, plus a sleep timer.
(() => {
  const $ = (id) => document.getElementById(id);
  const audio = $('audio');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  const PINNED = ['weei', 'sportshub'];   // always shown first, in this order
  const SOON_MIN = 30;           // a game starting within this many minutes counts as "starting soon"
  const POLL_MS = 60 * 1000;     // how often to re-check scoreboards
  const RB_HOSTS = ['de1', 'fi1', 'de2', 'nl1'].map((h) => `https://${h}.api.radio-browser.info`);
  const HLS_JS = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js';

  // ---------- distance ----------
  function miles(a, b) {
    const R = 3958.8, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  for (const s of STATIONS) s.dist = s.lat == null ? Infinity : miles(BOSTON, s);

  // ---------- live games (ESPN public scoreboard) ----------
  let games = {};            // league -> events[]
  let lastCheck = null, checkFailed = false;

  async function loadScores() {
    const leagues = [...new Set(STATIONS.flatMap((s) => s.teams.map((t) => t[0])))];
    let failures = 0;
    await Promise.all(leagues.map(async (lg) => {
      // Ask for today's and yesterday's games by date. Without a date ESPN can still be showing
      // last night's scoreboard in the morning, and a late game can run past midnight.
      const day = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      const today = new Date(), yesterday = new Date(Date.now() - 864e5);
      const results = await Promise.all([today, yesterday].map(async (d) => {
        try {
          const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${LEAGUES[lg].path}/scoreboard?dates=${day(d)}&limit=200${LEAGUES[lg].query ? `&${LEAGUES[lg].query}` : ''}`, { cache: 'no-store' });
          if (!res.ok) throw new Error(res.status);
          return (await res.json()).events || [];
        } catch { return null; }
      }));
      if (results.every((r) => r === null)) { failures++; return; }
      const seen = new Set();
      games[lg] = results.flat().filter((ev) => ev && !seen.has(ev.id || ev.date + ev.name) && seen.add(ev.id || ev.date + ev.name));
    }));
    checkFailed = failures === leagues.length && leagues.length > 0;
    lastCheck = new Date();
    render();
    checkSleepForGameEnd();
  }

  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  // ESPN lists national radio broadcasts next to the TV ones ("ERADM" is ESPN Radio).
  const onRadio = (comp, code) => (comp?.geoBroadcasts || []).some((b) => b.type?.shortName === 'Radio'
    && b.market?.type === 'National' && b.media?.shortName === code);

  // Summarise a station's game today: { state: 'in'|'soon'|'pre'|'post', text, start }
  function gameFor(st) {
    let best = null;
    const rank = { in: 0, soon: 1, pre: 2, post: 3 };
    // A national network carries whatever games ESPN lists it for, not particular teams.
    const wanted = st.radio ? Object.keys(LEAGUES).map((lg) => [lg, null]) : st.teams;
    for (const [lg, team] of wanted) {
      for (const ev of games[lg] || []) {
        const comp = ev.competitions?.[0];
        const teams = comp?.competitors || [];
        if (st.radio ? !onRadio(comp, st.radio) : !teams.some((c) => (c.team?.displayName || '').endsWith(team))) continue;
        let state = ev.status?.type?.state || 'pre';
        const start = new Date(ev.date);
        // ESPN shows next season's opener during the off-season: only count games that are
        // on now, scheduled for today, or finished within the last few hours.
        if (state === 'pre' && !sameDay(start, new Date())) continue;
        if (state === 'post' && Date.now() - start > 8 * 3600e3) continue;
        if (state === 'pre' && start - Date.now() < SOON_MIN * 60000) state = 'soon';
        const away = teams.find((c) => c.homeAway === 'away') || teams[1];
        const home = teams.find((c) => c.homeAway === 'home') || teams[0];
        const ab = (c) => c?.team?.abbreviation || c?.team?.shortDisplayName || '';
        let text;
        if (state === 'pre' || state === 'soon') {
          text = `${ab(away)} at ${ab(home)} · ${start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
        } else {
          text = `${ab(away)} ${away?.score ?? ''} – ${ab(home)} ${home?.score ?? ''} · ${ev.status?.type?.shortDetail || ''}`;
        }
        const g = { state, text, line: `${LEAGUES[lg].label} · ${text}`, start, lg, id: ev.id, league: LEAGUES[lg].label };
        if (!best || rank[g.state] < rank[best.state] || (rank[g.state] === rank[best.state] && g.start < best.start)) best = g;
      }
    }
    return best;
  }

  // ---------- rendering ----------
  let current = null;        // station being played
  let playing = false;

  // Pro teams' stations usually may only stream games to fans near the team. Boston stands in for
  // the listener, so the app never needs the phone's location.
  const HOME_MILES = 90;
  const OFFICIAL = {
    nba: ['NBA League Pass Audio (paid)', 'https://support.watch.nba.com/hc/en-us/articles/44106506235031-NBA-League-Pass-Audio'],
    nfl: ['NFL+ live audio (paid)', 'https://support.nfl.com/hc/en-us/articles/35869715432468-What-games-can-I-listen-to-with-live-audio-on-NFL'],
    mlb: ['MLB+ live audio (paid)', 'https://www.mlb.com/live-stream-games/subscribe/mlbplus'],
    nhl: ['NHL team audio', 'https://www.nhl.com/info/team-audio'],
  };
  const outOfTown = (st, g) => !!g && g.state !== 'post' && !st.radio && !!OFFICIAL[g.lg] && st.dist > HOME_MILES;

  function card(st) {
    const g = gameFor(st);
    const live = g && g.state === 'in';
    const where = [st.dial, st.city, Number.isFinite(st.dist) ? (st.dist < 5 ? '' : `${Math.round(st.dist)} mi`) : ''].filter(Boolean).join(' · ');
    let game = '';
    if (g && g.state === 'in') game = `<div class="game">${esc(g.line)}</div>`;
    else if (g && (g.state === 'soon' || g.state === 'pre')) game = `<div class="game later">${g.state === 'soon' ? 'Starting soon · ' : 'Tonight · '}${esc(g.line)}</div>`;
    else if (g && g.state === 'post') game = `<div class="game" style="color:var(--dim)">Final · ${esc(g.line.replace(/ · [^·]*$/, ''))}</div>`;
    if (outOfTown(st, g)) game += '<div class="limit">May be blocked outside the team’s area</div>';
    const badge = live ? '<span class="badge">LIVE</span>' : g?.state === 'soon' ? '<span class="badge eq">SOON</span>' : '';
    const chips = st.teams.length ? `<div class="chips">${st.teams.map((t) => `<span class="chip">${esc(t[1])} <small>${esc(LEAGUES[t[0]].label)}</small></span>`).join('')}</div>` : '';
    const cls = ['st', live && 'live', current === st && 'playing'].filter(Boolean).join(' ');
    return `<li class="${cls}">
      <button class="main" data-play="${esc(st.id)}" aria-label="Play ${esc(st.name)}">
        <div class="name">${esc(st.name)} ${badge}${current === st && playing ? '<span class="chip">Playing</span>' : ''}</div>
        <div class="where">${esc(where)}</div>${game}${chips}
      </button>
      <button class="more" data-info="${esc(st.id)}" aria-label="Station details for ${esc(st.name)}">⋯</button>
    </li>`;
  }

  // League filter buttons (the two Boston stations always stay on top).
  const FILTERS = [['all', 'All'], ['nfl', 'NFL'], ['mlb', 'MLB'], ['nba', 'NBA'], ['ncaaf', 'College football']];
  let filter = store.get('gr-filter', 'all');
  if (!FILTERS.some((f) => f[0] === filter)) filter = 'all';
  function drawFilters() {
    $('filters').innerHTML = FILTERS.map(([k, label]) => `<button type="button" data-filter="${k}" aria-pressed="${k === filter}">${label}</button>`).join('');
  }
  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    filter = b.dataset.filter; store.set('gr-filter', filter); drawFilters(); render();
  });
  drawFilters();

  function render() {
    const all = STATIONS.map((s) => ({ s, g: gameFor(s) }));
    const pinned = PINNED.map((id) => all.find((x) => x.s.id === id)).filter(Boolean);
    const inFilter = (x) => filter === 'all' || x.s.teams.some((t) => t[0] === filter) || (x.s.radio && x.g?.lg === filter);
    const withGame = all.filter((x) => !pinned.includes(x) && inFilter(x));
    // A game on national radio isn't tied to a team's home area, so it goes ahead of out-of-town stations.
    const near = (x) => (x.s.radio && x.g && x.g.state !== 'post' ? 0 : x.s.dist);
    const byDist = (a, b) => (near(a) === near(b) ? 0 : near(a) - near(b)) || a.s.name.localeCompare(b.s.name);
    const onAir = withGame.filter((x) => x.g && (x.g.state === 'in' || x.g.state === 'soon'))
      .sort((a, b) => (a.g.state === 'in' ? 0 : 1) - (b.g.state === 'in' ? 0 : 1) || byDist(a, b));
    const away = onAir.filter((x) => outOfTown(x.s, x.g)), near90 = onAir.filter((x) => !away.includes(x));
    const later = withGame.filter((x) => x.g && x.g.state === 'pre')
      .sort((a, b) => outOfTown(a.s, a.g) - outOfTown(b.s, b.g) || byDist(a, b));
    const rest = withGame.filter((x) => !onAir.includes(x) && !later.includes(x)).sort(byDist);
    $('pinned-list').innerHTML = pinned.map((x) => card(x.s)).join('');
    $('live-section').hidden = !near90.length;
    $('live-list').innerHTML = near90.map((x) => card(x.s)).join('');
    $('away-section').hidden = !away.length;
    $('away-list').innerHTML = away.map((x) => card(x.s)).join('');
    $('later-section').hidden = !later.length;
    $('later-list').innerHTML = later.map((x) => card(x.s)).join('');
    $('list').innerHTML = rest.map((x) => card(x.s)).join('');
    $('all-heading').textContent = onAir.length || later.length ? 'All other stations, closest to Boston first' : 'Stations, closest to Boston first';
    if (!rest.length) $('all-heading').textContent = '';
    const n = all.filter((x) => x.g && x.g.state === 'in').length;
    const nLater = all.filter((x) => x.g && x.g.state === 'pre').length;
    $('status').textContent = checkFailed ? 'Could not reach the scoreboard. Showing stations by distance.'
      : lastCheck ? `${n ? `${n} station${n > 1 ? 's' : ''} with a live game` : 'No live games right now'}${nLater ? ` · ${nLater} later today` : ''} · checked ${lastCheck.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
      : 'Checking for live games…';
    updatePlayer();
  }

  // ---------- finding streams ----------
  // First choice: TuneIn, looked up by our own server (api/stream.js).
  // Backup: radio-browser.info, a free public directory the page can ask directly.
  const overrides = store.get('gr-overrides', {});    // id -> url the user typed
  const found = store.get('gr-streams-2', {});          // id -> { urls, at }
  const KEEP = 3 * 3600e3;                            // TuneIn addresses can expire; refresh every few hours

  async function timedFetch(url, ms = 8000) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { return await fetch(url, { signal: ctl.signal }); } finally { clearTimeout(t); }
  }

  async function tuneinStreams(st) {
    try {
      const q = new URLSearchParams(/^s\d+$/.test(st.tunein) ? { id: st.tunein }
        : st.dial === 'National' ? { network: 1, name: st.name }
        : { call: st.tunein.split(' ')[0], name: st.name, dial: st.dial, city: st.city });
      const res = await timedFetch(`api/stream?${q}`, 20000);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.streams || []).map((x) => x.url);
    } catch { return []; }
  }

  async function rbStreams(st) {
    for (const host of RB_HOSTS) {
      try {
        const res = await timedFetch(`${host}/json/stations/byname/${encodeURIComponent(st.tunein || st.name)}?hidebroken=true&order=clickcount&reverse=true&limit=10`, 6000);
        if (!res.ok) continue;
        // Only accept an English station whose name has these exact call letters and dial number.
        const call = (st.tunein || '').split(' ')[0].replace(/-(FM|AM)$/, '').toLowerCase();
        const dials = st.dial.match(/\d+(\.\d+)?/g) || [];
        const rows = (await res.json()).filter((r) => {
          const words = (r.name || '').toLowerCase().split(/[^a-z0-9.]+/);
          return (r.countrycode === 'US' || r.countrycode === 'CA') && (!r.language || /english/i.test(r.language))
            && words.includes(call) && dials.some((d) => words.includes(d));
        });
        return rows.map((r) => r.url_resolved || r.url).filter(Boolean);
      } catch {}
    }
    return [];
  }

  async function findStreams(st, force) {
    const cached = found[st.id];
    if (!force && cached && Date.now() - cached.at < KEEP && cached.urls.length) return cached.urls;
    let urls = await tuneinStreams(st);
    if (!urls.length) urls = await rbStreams(st);
    // Secure (https) streams first: phones refuse plain-http audio on a secure page.
    urls = [...new Set(urls)].sort((a, b) => b.startsWith('https:') - a.startsWith('https:')).slice(0, 6);
    found[st.id] = { urls, at: Date.now() };
    store.set('gr-streams-2', found);
    return urls;
  }

  function candidates(st) {
    if (overrides[st.id]) return [overrides[st.id]];
    const list = [...st.streams];
    for (const u of found[st.id]?.urls || []) if (!list.includes(u)) list.push(u);
    return list;
  }

  // ---------- playback ----------
  // A tiny silent clip, played straight from the tap so phones allow audio to start
  // even if we then have to look up the stream address.
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  let attempt = 0;

  async function play(st) {
    const my = ++attempt;
    current = st; playing = false;
    setDetail('Connecting…');
    render();
    // Always leave the previous station first, so it can't keep playing under the new name.
    if (hls) { hls.destroy(); hls = null; }
    audio.src = SILENT; audio.play().catch(() => {});
    let list = candidates(st);
    if (!list.length || (!overrides[st.id] && !st.streams.length && Date.now() - (found[st.id]?.at || 0) > KEEP)) {
      await findStreams(st);
      if (my !== attempt) return;
      list = candidates(st);
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const url of list) {
        if (my !== attempt) return;
        if (await tryUrl(url, my)) return;
      }
      if (pass === 0 && !overrides[st.id]) {          // refresh the lookup once and retry
        const tried = list;
        const fresh = await findStreams(st, true);
        if (my !== attempt) return;
        list = fresh.filter((u) => !tried.includes(u));
        if (!list.length) break;
      } else break;
    }
    if (my !== attempt) return;
    playing = false;
    setDetail('Stream not available right now. Tap ⋯ for TuneIn.');
    render();
  }

  function tryUrl(url, my) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok) => {
        if (done) return; done = true; clearTimeout(t);
        audio.removeEventListener('playing', onOk); audio.removeEventListener('error', onErr);
        resolve(ok);
      };
      const onOk = () => { if (my === attempt) { playing = true; setDetail(); render(); } finish(true); };
      const onErr = () => finish(false);
      const t = setTimeout(() => finish(false), 15000);
      audio.addEventListener('playing', onOk);
      audio.addEventListener('error', onErr);
      audio.volume = 1;
      setSource(url).then(() => audio.play().catch((e) => { if (e.name === 'NotAllowedError') { setDetail('Tap play to start'); finish(true); } })
        ).catch(() => finish(false));
    });
  }

  // HLS (.m3u8) streams play natively on iPhone; elsewhere use the hls.js library.
  let hls = null, hlsLib = null;
  function loadHls() {
    hlsLib = hlsLib || new Promise((ok, fail) => {
      const sc = document.createElement('script');
      sc.src = HLS_JS; sc.onload = () => ok(window.Hls); sc.onerror = fail;
      document.head.appendChild(sc);
    });
    return hlsLib;
  }
  async function setSource(url) {
    if (hls) { hls.destroy(); hls = null; }
    const isHls = /\.m3u8(\?|$)/i.test(url);
    if (isHls && !audio.canPlayType('application/vnd.apple.mpegurl')) {
      const Hls = await loadHls();
      if (Hls && Hls.isSupported()) {
        hls = new Hls();
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) audio.dispatchEvent(new Event('error')); });
        hls.loadSource(url); hls.attachMedia(audio);
        return;
      }
    }
    audio.src = url;
  }

  function stop() {
    attempt++;
    audio.pause();
    if (hls) { hls.destroy(); hls = null; }
    audio.removeAttribute('src'); audio.load();
    playing = false;
    render();
  }

  function setDetail(text) {
    const g = current && gameFor(current);
    $('now-detail').textContent = text || (g && g.state === 'in' ? `${g.line}` : current ? `${current.dial} · ${current.city}` : '');
  }

  function updatePlayer() {
    if (!current) return;
    $('player').hidden = false;
    $('now-name').textContent = current.name;
    if (playing) setDetail();
    $('play').textContent = playing ? '❚❚' : '▶';
    $('play').setAttribute('aria-label', playing ? 'Stop' : 'Play');
    if ('mediaSession' in navigator) {
      const g = gameFor(current);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.name,
        artist: g && g.state === 'in' ? g.line : current.dial,
        album: 'Game Radio',
        artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    }
  }

  audio.addEventListener('pause', () => { if (playing && audio.src !== SILENT) { playing = false; render(); } });
  audio.addEventListener('playing', () => { if (current && !playing && audio.src !== SILENT) { playing = true; render(); } });
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => current && play(current));
    navigator.mediaSession.setActionHandler('pause', stop);
    try { navigator.mediaSession.setActionHandler('stop', stop); } catch {}
  }

  // ---------- sleep timer ----------
  let sleepEnd = null;        // time (ms) to stop
  let sleepGame = null;       // game id: stop when that game ends
  let fading = false;
  const SLEEP_CHOICES = [15, 30, 45, 60, 90, 120];

  function setSleep(min) {
    sleepGame = null; sleepEnd = min ? Date.now() + min * 60000 : null;
    store.set('gr-sleep-last', min);
    tick();
  }
  function setSleepGame() {
    sleepGame = (current && gameFor(current)?.id) || null;
    sleepEnd = Date.now() + 5 * 3600000;      // safety cap: never run more than 5 hours
    tick();
  }
  function cancelSleep() { sleepEnd = null; sleepGame = null; fading = false; audio.volume = 1; tick(); }

  function sleepNow() {
    cancelSleep();
    stop();
    setDetail('Sleep timer: radio turned off');
  }

  function tick() {
    const btn = $('sleep');
    if (!sleepEnd) { btn.textContent = 'Sleep'; btn.classList.remove('on'); return; }
    const left = sleepEnd - Date.now();
    if (left <= 0) return sleepNow();
    // Fade out over the last 20 seconds (phones that lock volume just stop at the end).
    if (left < 20000) { fading = true; try { audio.volume = Math.max(0, left / 20000); } catch {} }
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    btn.textContent = sleepGame ? 'Game end' : (m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`);
    btn.classList.add('on');
  }
  setInterval(tick, 1000);
  audio.addEventListener('timeupdate', () => { if (sleepEnd && Date.now() >= sleepEnd) sleepNow(); });

  function checkSleepForGameEnd() {
    if (!sleepGame) return;
    const ev = Object.values(games).flat().find((x) => x.id === sleepGame);
    if (!ev || ev.status?.type?.state === 'post') {
      // Give the post-game wrap-up a couple of minutes, then turn off.
      sleepGame = null; sleepEnd = Date.now() + 2 * 60000; tick();
    }
  }

  function openSleep() {
    const g = current && gameFor(current);
    const live = g && (g.state === 'in' || g.state === 'soon');
    $('sleep-options').innerHTML = SLEEP_CHOICES.map((m) => `<button type="button" data-min="${m}">${m < 60 ? `${m} min` : `${m / 60} hr${m > 60 ? 's' : ''}`}</button>`).join('')
      + (live ? '<button type="button" class="wide" data-game="1">When this game ends</button>' : '');
    $('sleep-custom').value = '';
    $('sleep-dialog').showModal();
  }
  $('sleep').addEventListener('click', openSleep);
  $('sleep-options').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.game) setSleepGame(); else setSleep(Number(b.dataset.min));
    $('sleep-dialog').close();
  });
  $('sleep-custom-go').addEventListener('click', () => {
    const m = Number($('sleep-custom').value);
    if (m > 0) { setSleep(Math.min(m, 600)); $('sleep-dialog').close(); }
  });
  $('sleep-off').addEventListener('click', () => { cancelSleep(); $('sleep-dialog').close(); });

  // ---------- station details ----------
  let editing = null;
  function openInfo(st) {
    editing = st;
    $('sd-name').textContent = st.name;
    $('sd-sub').textContent = [st.dial, st.city, Number.isFinite(st.dist) ? `${Math.round(st.dist)} miles from Boston` : ''].filter(Boolean).join(' · ');
    $('sd-teams').textContent = st.teams.length ? `Games: ${st.teams.map((t) => `${t[1]} (${LEAGUES[t[0]].label})`).join(', ')}` : 'National sports talk and network games';
    if (st.radio) $('sd-teams').textContent = 'National broadcasts: bowls and the playoff, plus selected NBA and MLB games';
    const g = gameFor(st);
    const lg = outOfTown(st, g) ? g.lg : st.dist > HOME_MILES && !st.radio ? st.teams.map((t) => t[0]).find((l) => OFFICIAL[l]) : null;
    $('sd-official').hidden = !lg;
    if (lg) { $('sd-official').textContent = `Hear any team: ${OFFICIAL[lg][0]}`; $('sd-official').href = OFFICIAL[lg][1]; }
    $('sd-site').href = `https://tunein.com/search/?query=${encodeURIComponent(st.tunein || st.name)}`;
    $('sd-stream').value = overrides[st.id] || '';
    const c = candidates(st);
    $('sd-current').textContent = c.length ? `Using: ${c[0]}` : 'Stream address will be looked up when you play it.';
    $('station-dialog').showModal();
  }
  $('sd-save').addEventListener('click', () => {
    const v = $('sd-stream').value.trim();
    if (v) overrides[editing.id] = v; else delete overrides[editing.id];
    store.set('gr-overrides', overrides);
    $('station-dialog').close();
    if (current === editing) play(editing);
  });

  // ---------- wiring ----------
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-play]');
    if (p) {
      const st = STATIONS.find((s) => s.id === p.dataset.play);
      if (current === st && playing) stop(); else play(st);
      return;
    }
    const i = e.target.closest('[data-info]');
    if (i) openInfo(STATIONS.find((s) => s.id === i.dataset.info));
  });
  $('play').addEventListener('click', () => { if (playing) stop(); else if (current) play(current); });
  $('refresh').addEventListener('click', loadScores);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadScores(); });
  setInterval(() => { if (!document.hidden || sleepGame) loadScores(); }, POLL_MS);

  render();
  loadScores();
  // Look up stream addresses ahead of time so a tap starts playing right away.
  // Look up streams for stations with games today ahead of time, so a tap starts faster.
  setTimeout(async () => {
    for (const st of STATIONS) {
      const g = gameFor(st);
      if (g && g.state !== 'post' && !st.streams.length && !overrides[st.id]) await findStreams(st);
    }
  }, 4000);
})();
