// Vercel serverless function: find a station's live stream through TuneIn.
//   GET /api/stream?call=WIP-FM&name=...&dial=WIP-FM 94.1&city=Philadelphia, PA
//   GET /api/stream?network=1&name=ESPN Radio     a national network
//   GET /api/stream?id=s12345                      a known TuneIn station id
// Responds with { id, station, checked, streams: [{ url, type, bitrate }] }. "checked" lists
// the TuneIn stations that were considered and whether each was accepted.
// Runs on the server because TuneIn's lookup does not allow calls from web pages.

const UA = 'Mozilla/5.0 (compatible; GameRadio/1.0)';
const BASE = 'https://opml.radiotime.com';

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`TuneIn ${res.status}`);
  return res.json();
}

// Flatten TuneIn outlines (results can be grouped under "children").
function flatten(items) {
  const out = [];
  for (const it of items || []) {
    out.push(it);
    if (Array.isArray(it.children)) out.push(...flatten(it.children));
  }
  return out;
}

async function searchTuneIn(query) {
  const data = await getJson(`${BASE}/Search.ashx?render=json&types=station&query=${encodeURIComponent(query)}`);
  return flatten(data.body).filter((x) => x.type === 'audio' && /^s\d+$/.test(x.guide_id || ''));
}

async function describe(id) {
  try {
    const data = await getJson(`${BASE}/Describe.ashx?render=json&id=${id}`);
    return flatten(data.body)[0] || {};
  } catch { return {}; }
}

const baseCall = (c) => String(c || '').toUpperCase().trim().replace(/-?(FM|AM)\d?$/, '').trim();
const plain = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim();

// Decide whether a TuneIn station really is the one we want. Being wrong is worse than
// finding nothing, so anything that can't be confirmed is rejected.
//   want: { call, name, dial, city, network }     info: TuneIn's description
function matches(want, item, info) {
  const title = plain(info.name || item.text);
  const text = plain([info.name, item.text, info.slogan, item.subtext].filter(Boolean).join(' '));
  if (info.language && !/english/i.test(info.language)) return false;
  if (/\b(spanish|espa.ol|deportes|en vivo|radio en)\b/.test(text)) return false;
  if (want.network) return title === plain(want.name);

  const sign = String(info.call_sign || '').toUpperCase();
  if (/HD-?[2-9]/.test(sign) || /\bhd ?[2-9]\b/.test(title)) return false;      // side channels
  const dials = (String(want.dial || '').match(/\d+(\.\d+)?/g) || []).map(Number);
  const freq = Number(info.frequency) || null;
  const freqOk = freq ? dials.includes(freq) : dials.some((d) => ` ${text} `.includes(` ${d} `));
  const signOk = sign ? baseCall(sign) === baseCall(want.call)
    : ` ${text} `.includes(` ${baseCall(want.call).toLowerCase()} `);
  const town = plain(String(want.city || '').split(',')[0]);
  const cityOk = !!town && plain(info.location || '').includes(town);
  if (freq && !freqOk) return false;                 // e.g. KIRO-FM 97.3 is not KIRO 710
  return signOk && (freqOk || cityOk);
}

async function findStation(want) {
  const town = String(want.city || '').split(',')[0];
  const queries = want.network ? [want.name]
    : [want.call, baseCall(want.call), `${want.name} ${town}`, want.name];
  const seen = new Set(), checked = [];
  for (const q of [...new Set(queries.filter(Boolean))]) {
    const items = (await searchTuneIn(q)).filter((x) => !seen.has(x.guide_id)).slice(0, 8);
    items.forEach((x) => seen.add(x.guide_id));
    const infos = await Promise.all(items.map((x) => describe(x.guide_id)));
    for (let k = 0; k < items.length; k++) {
      const info = infos[k], ok = matches(want, items[k], info);
      checked.push({ id: items[k].guide_id, name: info.name || items[k].text, call: info.call_sign, freq: info.frequency, location: info.location, language: info.language, ok });
      if (ok) return { id: items[k].guide_id, station: info.name || items[k].text, checked };
    }
  }
  return { id: null, checked };
}

// Some entries point at a .pls/.m3u playlist: read it to get the real stream addresses.
async function expand(url) {
  if (!/\.(pls|m3u)(\?|$)/i.test(url)) return [url];
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    const text = await res.text();
    const urls = [...text.matchAll(/(?:^|=)\s*(https?:\/\/\S+)/gim)].map((m) => m[1].trim());
    return urls.length ? urls : [url];
  } catch {
    return [url];
  }
}

// TuneIn stamps the address with the location of whoever asked, which here is this server, not
// the listener. Leave it out so the station sees the listener's own connection.
function dropServerLocation(url) {
  try {
    const u = new URL(url);
    for (const k of ['lat', 'lon', 'long']) u.searchParams.delete(k);
    return u.toString();
  } catch { return url; }
}

module.exports = async (req, res) => {
  const query = req.query || {};
  const get = (k) => String(query[k] || '').slice(0, 80);
  try {
    let gid = /^s\d+$/.test(get('id')) ? get('id') : null;
    let station = null, checked;
    if (!gid && (get('call') || get('name'))) {
      const hit = await findStation({ call: get('call'), name: get('name'), dial: get('dial'), city: get('city'), network: get('network') === '1' });
      ({ station = null, checked } = hit); gid = hit.id;
    }
    if (!gid) {
      res.status(404).json({ error: 'No confirmed match on TuneIn', checked, streams: [] });
      return;
    }
    const tune = await getJson(`${BASE}/Tune.ashx?render=json&formats=mp3,aac,hls&id=${gid}`);
    const streams = [];
    for (const item of flatten(tune.body)) {
      // TuneIn answers with a recorded "not available" message when it can't play a station.
      if (!item.url || item.element !== 'audio' || /cdn-cms\.tunein\.com/.test(item.url)) continue;
      for (const url of await expand(item.url)) {
        streams.push({ url: dropServerLocation(url), type: item.media_type || '', bitrate: Number(item.bitrate) || 0 });
      }
    }
    // HTTPS first (phones block plain-http audio on an https page), then higher reliability order as given.
    streams.sort((a, b) => (b.url.startsWith('https:') - a.url.startsWith('https:')));
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    res.status(200).json({ id: gid, station, checked, streams });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e), streams: [] });
  }
};
