// Vercel serverless function: find a station's live stream through TuneIn.
//   GET /api/stream?q=WBZ-FM           search TuneIn and return stream addresses
//   GET /api/stream?id=s12345          use a known TuneIn station id
// Responds with { id, station, streams: [{ url, type, bitrate }] }.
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

async function search(query) {
  const data = await getJson(`${BASE}/Search.ashx?render=json&types=station&query=${encodeURIComponent(query)}`);
  const all = flatten(data.body).filter((x) => x.type === 'audio' && /^s\d+$/.test(x.guide_id || ''));
  if (!all.length) return null;
  // Prefer a result whose name or description mentions what we searched for.
  const words = query.toLowerCase().split(/\s+/);
  const hay = (x) => `${x.text || ''} ${x.subtext || ''} ${x.URL || ''}`.toLowerCase();
  return all.find((x) => words.every((w) => hay(x).includes(w))) || all[0];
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

module.exports = async (req, res) => {
  const { q, id } = req.query || {};
  try {
    let gid = /^s\d+$/.test(id || '') ? id : null;
    let station = null;
    if (!gid && q) {
      const hit = await search(String(q).slice(0, 80));
      if (hit) { gid = hit.guide_id; station = hit.text; }
    }
    if (!gid) {
      res.status(404).json({ error: 'Station not found on TuneIn', streams: [] });
      return;
    }
    const tune = await getJson(`${BASE}/Tune.ashx?render=json&formats=mp3,aac,hls&id=${gid}`);
    const streams = [];
    for (const item of flatten(tune.body)) {
      if (!item.url || item.element !== 'audio') continue;
      for (const url of await expand(item.url)) {
        streams.push({ url, type: item.media_type || '', bitrate: Number(item.bitrate) || 0 });
      }
    }
    // HTTPS first (phones block plain-http audio on an https page), then higher reliability order as given.
    streams.sort((a, b) => (b.url.startsWith('https:') - a.url.startsWith('https:')));
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    res.status(200).json({ id: gid, station, streams });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e), streams: [] });
  }
};
