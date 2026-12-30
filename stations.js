// Station list: one flagship station for every NFL, MLB and NBA team (plus a few extras).
// Edit this file to fix a team, add a station, or change how its stream is found.
//
// Each station: [id, name, call letters / dial, city, teams, tunein]
//   teams   list of [league, team nickname], e.g. ['mlb', 'Red Sox'].
//           The nickname must match the end of ESPN's team name ("Boston Red Sox").
//   tunein  what to search for on TuneIn to find the stream (usually the call letters),
//           or a TuneIn station id like 's12345' if you know it.
// Direct stream addresses are in STREAMS below and are tried before TuneIn.
//
// Team radio deals change. Lines marked "check" were the least certain when this was made.

window.LEAGUES = {
  nfl: { label: 'NFL', path: 'football/nfl' },
  mlb: { label: 'MLB', path: 'baseball/mlb' },
  ncaaf: { label: 'CFB', path: 'football/college-football', query: 'groups=80' },  // groups=80: all FBS games
  nba: { label: 'NBA', path: 'basketball/nba' },
  nhl: { label: 'NHL', path: 'hockey/nhl' },
  mls: { label: 'MLS', path: 'soccer/usa.1' },
};

window.BOSTON = { lat: 42.3601, lon: -71.0589 };

const CITIES = {
  'Boston, MA': [42.3601, -71.0589], 'New York, NY': [40.7128, -74.006], 'Philadelphia, PA': [39.9526, -75.1652],
  'Baltimore, MD': [39.2904, -76.6122], 'Washington, DC': [38.9072, -77.0369], 'Toronto, ON': [43.6532, -79.3832],
  'Buffalo, NY': [42.8864, -78.8784], 'Pittsburgh, PA': [40.4406, -79.9959], 'Cleveland, OH': [41.4993, -81.6944],
  'Detroit, MI': [42.3314, -83.0458], 'Cincinnati, OH': [39.1031, -84.512], 'Indianapolis, IN': [39.7684, -86.1581],
  'Chicago, IL': [41.8781, -87.6298], 'Milwaukee, WI': [43.0389, -87.9065], 'Minneapolis, MN': [44.9778, -93.265],
  'St. Louis, MO': [38.627, -90.1994], 'Kansas City, MO': [39.0997, -94.5786], 'Charlotte, NC': [35.2271, -80.8431],
  'Atlanta, GA': [33.749, -84.388], 'Nashville, TN': [36.1627, -86.7816], 'Memphis, TN': [35.1495, -90.049],
  'Jacksonville, FL': [30.3322, -81.6557], 'Orlando, FL': [28.5383, -81.3792], 'Tampa, FL': [27.9506, -82.4572],
  'Miami, FL': [25.7617, -80.1918], 'New Orleans, LA': [29.9511, -90.0715], 'Houston, TX': [29.7604, -95.3698],
  'Dallas, TX': [32.7767, -96.797], 'San Antonio, TX': [29.4241, -98.4936], 'Oklahoma City, OK': [35.4676, -97.5164],
  'Denver, CO': [39.7392, -104.9903], 'Salt Lake City, UT': [40.7608, -111.891], 'Phoenix, AZ': [33.4484, -112.074],
  'Las Vegas, NV': [36.1699, -115.1398], 'Los Angeles, CA': [34.0522, -118.2437], 'San Diego, CA': [32.7157, -117.1611],
  'San Francisco, CA': [37.7749, -122.4194], 'Sacramento, CA': [38.5816, -121.4944], 'Portland, OR': [45.5152, -122.6784],
  'Seattle, WA': [47.6062, -122.3321],
  'Champaign, IL': [40.1164, -88.2434], 'Bloomington, IN': [39.1653, -86.5264], 'Des Moines, IA': [41.5868, -93.625],
  'Lincoln, NE': [40.8136, -96.7026], 'Columbus, OH': [39.9612, -82.9988], 'Eugene, OR': [44.0521, -123.0868],
  'State College, PA': [40.7934, -77.86], 'West Lafayette, IN': [40.4259, -86.9081], 'New Brunswick, NJ': [40.4862, -74.4518],
  'Madison, WI': [43.0731, -89.4012], 'Birmingham, AL': [33.5186, -86.8104], 'Little Rock, AR': [34.7465, -92.2896],
  'Auburn, AL': [32.6099, -85.4808], 'Gainesville, FL': [29.6516, -82.3248], 'Lexington, KY': [38.0406, -84.5037],
  'Baton Rouge, LA': [30.4515, -91.1871], 'Starkville, MS': [33.4504, -88.8184], 'Columbia, MO': [38.9517, -92.3341],
  'Oxford, MS': [34.3665, -89.5192], 'Columbia, SC': [34.0007, -81.0348], 'Knoxville, TN': [35.9606, -83.9207],
  'Austin, TX': [30.2672, -97.7431], 'College Station, TX': [30.628, -96.3344],
};

const RAW = [
  ['sportshub', '98.5 The Sports Hub', 'WBZ-FM 98.5', 'Boston, MA', [['nfl', 'Patriots'], ['nba', 'Celtics'], ['nhl', 'Bruins'], ['mls', 'Revolution']], 'WBZ-FM'],
  ['weei', 'WEEI 93.7', 'WEEI-FM 93.7', 'Boston, MA', [['mlb', 'Red Sox']], 'WEEI-FM'],
  ['wfan', 'WFAN Sports Radio', 'WFAN 660 AM / 101.9 FM', 'New York, NY', [['mlb', 'Yankees'], ['nfl', 'Giants'], ['nba', 'Nets']], 'WFAN'],
  ['espnny', 'ESPN New York 880', 'WHSQ 880 AM', 'New York, NY', [['mlb', 'Mets'], ['nfl', 'Jets'], ['nba', 'Knicks'], ['nhl', 'Rangers']], 'WHSQ'],
  ['wip', 'SportsRadio 94WIP', 'WIP-FM 94.1', 'Philadelphia, PA', [['nfl', 'Eagles'], ['mlb', 'Phillies']], 'WIP-FM'],
  ['fanatic', '97.5 The Fanatic', 'WPEN 97.5', 'Philadelphia, PA', [['nba', '76ers']], 'WPEN'],
  ['wbal', 'WBAL / 98 Rock', 'WBAL 1090 AM / WIYY 97.9', 'Baltimore, MD', [['mlb', 'Orioles'], ['nfl', 'Ravens']], 'WBAL'],
  ['thefan1067', '106.7 The Fan', 'WJFK-FM 106.7', 'Washington, DC', [['nfl', 'Commanders'], ['mlb', 'Nationals'], ['nba', 'Wizards'], ['ncaaf', 'Maryland Terrapins']], 'WJFK-FM'], // Maryland: check
  ['fan590', 'Sportsnet 590 The Fan', 'CJCL 590 AM', 'Toronto, ON', [['mlb', 'Blue Jays'], ['nba', 'Raptors']], 'CJCL'],
  ['wgr', 'WGR 550 SportsRadio', 'WGR 550 AM', 'Buffalo, NY', [['nfl', 'Bills']], 'WGR'],
  ['wdve', 'WDVE 102.5', 'WDVE 102.5', 'Pittsburgh, PA', [['nfl', 'Steelers']], 'WDVE'],
  ['kdkafm', '93.7 The Fan', 'KDKA-FM 93.7', 'Pittsburgh, PA', [['mlb', 'Pirates']], 'KDKA-FM'],
  ['wtam', 'WTAM 1100', 'WTAM 1100 AM', 'Cleveland, OH', [['mlb', 'Guardians'], ['nba', 'Cavaliers']], 'WTAM'],
  ['wkrk', '92.3 The Fan', 'WKRK-FM 92.3', 'Cleveland, OH', [['nfl', 'Browns']], 'WKRK-FM'],
  ['wxyt', '97.1 The Ticket', 'WXYT-FM 97.1', 'Detroit, MI', [['nfl', 'Lions'], ['mlb', 'Tigers'], ['nba', 'Pistons']], 'WXYT'],
  ['wlw', '700 WLW', 'WLW 700 AM', 'Cincinnati, OH', [['nfl', 'Bengals'], ['mlb', 'Reds']], 'WLW'],
  ['wfni', '1070 The Fan', 'WFNI 1070 AM', 'Indianapolis, IN', [['nfl', 'Colts'], ['nba', 'Pacers']], 'WFNI'],
  ['espn1000', 'ESPN 1000', 'WMVP 1000 AM', 'Chicago, IL', [['nfl', 'Bears'], ['mlb', 'White Sox'], ['nba', 'Bulls']], 'WMVP'],
  ['score', '670 The Score', 'WSCR 670 AM', 'Chicago, IL', [['mlb', 'Cubs']], 'WSCR'],
  ['wtmj', 'WTMJ 620', 'WTMJ 620 AM', 'Milwaukee, WI', [['nfl', 'Packers'], ['mlb', 'Brewers'], ['nba', 'Bucks']], 'WTMJ'],
  ['kfan', 'KFAN 100.3', 'KFAN-FM 100.3', 'Minneapolis, MN', [['nfl', 'Vikings'], ['ncaaf', 'Minnesota Golden Gophers']], 'KFAN'], // Minnesota: check
  ['wcco', 'WCCO 830', 'WCCO 830 AM', 'Minneapolis, MN', [['mlb', 'Twins'], ['nba', 'Timberwolves']], 'WCCO'],
  ['kmox', 'KMOX 1120', 'KMOX 1120 AM', 'St. Louis, MO', [['mlb', 'Cardinals']], 'KMOX'],
  ['kfnz', '96.5 The Fan', 'KFNZ-FM 96.5', 'Kansas City, MO', [['nfl', 'Chiefs'], ['mlb', 'Royals']], 'KFNZ'],
  ['wrfx', '99.7 The Fox', 'WRFX 99.7', 'Charlotte, NC', [['nfl', 'Panthers']], 'WRFX'],
  ['wfnz', 'WFNZ 92.7', 'WFNZ-FM 92.7', 'Charlotte, NC', [['nba', 'Hornets']], 'WFNZ'],
  ['wcnn', '680 The Fan', 'WCNN 680 AM / 93.7 FM', 'Atlanta, GA', [['mlb', 'Braves']], 'WCNN'],
  ['wzgc', '92.9 The Game', 'WZGC 92.9', 'Atlanta, GA', [['nfl', 'Falcons'], ['nba', 'Hawks']], 'WZGC'],
  ['wgfx', '104.5 The Zone', 'WGFX 104.5', 'Nashville, TN', [['nfl', 'Titans'], ['ncaaf', 'Vanderbilt Commodores']], 'WGFX'], // Vanderbilt Commodores: check
  ['wmfs', '92.9 ESPN', 'WMFS-FM 92.9', 'Memphis, TN', [['nba', 'Grizzlies']], 'WMFS'],
  ['wjxl', '1010 XL', 'WJXL 1010 AM / 92.5 FM', 'Jacksonville, FL', [['nfl', 'Jaguars']], 'WJXL'],
  ['wygm', '96.9 The Game', 'WYGM 96.9', 'Orlando, FL', [['nba', 'Magic']], 'WYGM'],
  ['wdae', 'WDAE 95.7', 'WDAE 620 AM / 95.7 FM', 'Tampa, FL', [['nfl', 'Buccaneers'], ['mlb', 'Rays']], 'WDAE'],
  ['wqam', 'WQAM', 'WQAM 560 AM / 104.3 FM', 'Miami, FL', [['nba', 'Heat'], ['mlb', 'Marlins']], 'WQAM'],
  ['winz', 'Fox Sports 940', 'WINZ 940 AM', 'Miami, FL', [['nfl', 'Dolphins']], 'WINZ'],
  ['wwl', 'WWL 870 / 105.3', 'WWL 870 AM', 'New Orleans, LA', [['nfl', 'Saints'], ['nba', 'Pelicans']], 'WWL'],
  ['kilt', 'SportsRadio 610', 'KILT 610 AM', 'Houston, TX', [['nfl', 'Texans']], 'KILT'],
  ['kbme', 'SportsTalk 790', 'KBME 790 AM', 'Houston, TX', [['mlb', 'Astros'], ['nba', 'Rockets']], 'KBME'],
  ['krld', '105.3 The Fan', 'KRLD-FM 105.3', 'Dallas, TX', [['nfl', 'Cowboys'], ['mlb', 'Rangers'], ['nba', 'Mavericks']], 'KRLD-FM'],
  ['woai', 'WOAI 1200', 'WOAI 1200 AM', 'San Antonio, TX', [['nba', 'Spurs']], 'WOAI'],
  ['wwls', 'The Sports Animal', 'WWLS-FM 98.1', 'Oklahoma City, OK', [['nba', 'Thunder'], ['ncaaf', 'Oklahoma Sooners']], 'WWLS'], // Oklahoma Sooners: check
  ['koa', 'KOA 850', 'KOA 850 AM / 94.1 FM', 'Denver, CO', [['nfl', 'Broncos'], ['mlb', 'Rockies']], 'KOA'],
  ['altitude', 'Altitude Sports 92.5', 'KKSE-FM 92.5', 'Denver, CO', [['nba', 'Nuggets']], 'KKSE'],
  ['kzns', 'The Zone Sports Network', 'KZNS 1280 AM / 97.5 FM', 'Salt Lake City, UT', [['nba', 'Jazz']], 'KZNS'],
  ['kmvp', 'Arizona Sports 98.7', 'KMVP-FM 98.7', 'Phoenix, AZ', [['nfl', 'Cardinals'], ['mlb', 'Diamondbacks'], ['nba', 'Suns']], 'KMVP'],
  ['komp', 'KOMP 92.3', 'KOMP 92.3', 'Las Vegas, NV', [['nfl', 'Raiders']], 'KOMP'],
  ['kspn', 'ESPN LA 710', 'KSPN 710 AM', 'Los Angeles, CA', [['nba', 'Lakers'], ['ncaaf', 'USC Trojans']], 'KSPN'], // USC Trojans: check
  ['kysr', 'ALT 98.7', 'KYSR-FM 98.7', 'Los Angeles, CA', [['nfl', 'Chargers']], 'KYSR'],
  ['klac', 'AM 570 LA Sports', 'KLAC 570 AM', 'Los Angeles, CA', [['mlb', 'Dodgers'], ['nba', 'Clippers'], ['ncaaf', 'UCLA Bruins']], 'KLAC'], // UCLA: check
  ['kcbsfm', '93.1 Jack FM', 'KCBS-FM 93.1', 'Los Angeles, CA', [['nfl', 'Rams']], 'KCBS-FM'],
  ['klaa', 'AM 830', 'KLAA 830 AM', 'Los Angeles, CA', [['mlb', 'Angels']], 'KLAA'],
  ['kwfn', '97.3 The Fan', 'KWFN 97.3', 'San Diego, CA', [['mlb', 'Padres']], 'KWFN'],
  ['knbr', 'KNBR 680', 'KNBR 680 AM / 104.5 FM', 'San Francisco, CA', [['nfl', '49ers'], ['mlb', 'Giants']], 'KNBR'],
  ['kgmz', '95.7 The Game', 'KGMZ-FM 95.7', 'San Francisco, CA', [['nba', 'Warriors']], 'KGMZ'],
  ['khtk', 'Sactown Sports 1140', 'KHTK 1140 AM', 'Sacramento, CA', [['nba', 'Kings']], 'KHTK'],
  ['kste', 'KSTE 650', 'KSTE 650 AM', 'Sacramento, CA', [['mlb', 'Athletics']], 'KSTE'],
  ['kpoj', 'Rip City Radio 620', 'KPOJ 620 AM', 'Portland, OR', [['nba', 'Trail Blazers']], 'KPOJ'],
  ['kiro', 'Seattle Sports 710', 'KIRO 710 AM', 'Seattle, WA', [['nfl', 'Seahawks'], ['mlb', 'Mariners'], ['ncaaf', 'Washington Huskies']], 'KIRO 710'], // Washington Huskies: check
  // College football: Big Ten
  ['wdws', 'WDWS 1400', 'WDWS 1400 AM', 'Champaign, IL', [['ncaaf', 'Illinois Fighting Illini']], 'WDWS'],
  ['whcc', 'WHCC 105.1', 'WHCC 105.1', 'Bloomington, IN', [['ncaaf', 'Indiana Hoosiers']], 'WHCC'], // check
  ['who', 'WHO 1040', 'WHO 1040 AM', 'Des Moines, IA', [['ncaaf', 'Iowa Hawkeyes']], 'WHO 1040'],
  ['wwj', 'WWJ 950', 'WWJ 950 AM', 'Detroit, MI', [['ncaaf', 'Michigan Wolverines']], 'WWJ'], // check
  ['wjr', 'WJR 760', 'WJR 760 AM', 'Detroit, MI', [['ncaaf', 'Michigan State Spartans']], 'WJR'],
  ['klin', 'KLIN 1400', 'KLIN 1400 AM', 'Lincoln, NE', [['ncaaf', 'Nebraska Cornhuskers']], 'KLIN'], // check
  ['wgn', 'WGN 720', 'WGN 720 AM', 'Chicago, IL', [['ncaaf', 'Northwestern Wildcats']], 'WGN 720'], // check
  ['wbns', '97.1 The Fan', 'WBNS-FM 97.1', 'Columbus, OH', [['ncaaf', 'Ohio State Buckeyes']], 'WBNS-FM'],
  ['kugn', 'KUGN 590', 'KUGN 590 AM', 'Eugene, OR', [['ncaaf', 'Oregon Ducks']], 'KUGN'], // check
  ['wrsc', 'WRSC 103.1', 'WRSC-FM 103.1', 'State College, PA', [['ncaaf', 'Penn State Nittany Lions']], 'WRSC'], // check
  ['wazy', 'WAZY 96.5', 'WAZY 96.5', 'West Lafayette, IN', [['ncaaf', 'Purdue Boilermakers']], 'WAZY'], // check
  ['wctc', 'WCTC 1450', 'WCTC 1450 AM', 'New Brunswick, NJ', [['ncaaf', 'Rutgers Scarlet Knights']], 'WCTC'], // check
  ['wiba', 'WIBA 1310', 'WIBA 1310 AM', 'Madison, WI', [['ncaaf', 'Wisconsin Badgers']], 'WIBA'],
  // College football: SEC
  ['wjox', 'JOX 94.5', 'WJOX-FM 94.5', 'Birmingham, AL', [['ncaaf', 'Alabama Crimson Tide']], 'WJOX'],
  ['kabz', '103.7 The Buzz', 'KABZ 103.7', 'Little Rock, AR', [['ncaaf', 'Arkansas Razorbacks']], 'KABZ'],
  ['wgzz', 'WGZZ 94.3', 'WGZZ 94.3', 'Auburn, AL', [['ncaaf', 'Auburn Tigers']], 'WGZZ'], // check
  ['wruf', 'ESPN Gainesville 850', 'WRUF 850 AM', 'Gainesville, FL', [['ncaaf', 'Florida Gators']], 'WRUF'],
  ['wsb', 'WSB 750 / 95.5', 'WSB 750 AM / 95.5 FM', 'Atlanta, GA', [['ncaaf', 'Georgia Bulldogs']], 'WSB 750'],
  ['wlap', 'WLAP 630', 'WLAP 630 AM', 'Lexington, KY', [['ncaaf', 'Kentucky Wildcats']], 'WLAP'], // check
  ['wdgl', 'Eagle 98.1', 'WDGL 98.1', 'Baton Rouge, LA', [['ncaaf', 'LSU Tigers']], 'WDGL'],
  ['wkbb', 'WKBB 100.9', 'WKBB 100.9', 'Starkville, MS', [['ncaaf', 'Mississippi State Bulldogs']], 'WKBB'], // check
  ['ktgr', 'KTGR 1580', 'KTGR 1580 AM', 'Columbia, MO', [['ncaaf', 'Missouri Tigers']], 'KTGR'], // check
  ['wqlj', 'WQLJ 93.7', 'WQLJ 93.7', 'Oxford, MS', [['ncaaf', 'Ole Miss Rebels']], 'WQLJ'], // check
  ['wnkt', '107.5 The Game', 'WNKT 107.5', 'Columbia, SC', [['ncaaf', 'South Carolina Gamecocks']], 'WNKT'],
  ['wnml', 'The Sports Animal', 'WNML 99.1 / 990 AM', 'Knoxville, TN', [['ncaaf', 'Tennessee Volunteers']], 'WNML'],
  ['kvet', 'KVET 98.1', 'KVET-FM 98.1', 'Austin, TX', [['ncaaf', 'Texas Longhorns']], 'KVET'], // check
  ['wtaw', 'WTAW 1620', 'WTAW 1620 AM', 'College Station, TX', [['ncaaf', 'Texas A&M Aggies']], 'WTAW'],
];

// Direct streams, each found under the station's exact call letters.
const audacy = (code) => [`https://live.amperwave.net/direct/audacy-${code}aac-imc`];
const iheart = (n) => [`https://stream.revma.ihrhls.com/zc${n}/hls.m3u8`, `https://stream.revma.ihrhls.com/zc${n}`];
const triton = (code) => [`https://playerservices.streamtheworld.com/api/livestream-redirect/${code}.aac`];
const STREAMS = {
  weei: audacy('weeifm'), wfan: audacy('wfanam'), wip: audacy('wipfm'), kilt: audacy('kiltam'), wgr: audacy('wgram'),
  kdkafm: audacy('kdkafm'), wkrk: audacy('wkrkfm'), wxyt: audacy('wxytfm'), score: audacy('wscrfm'), wcco: audacy('wccoam'),
  kmox: audacy('kmoxam'), kfnz: audacy('kfnzfm'), krld: audacy('krldfm'), wqam: audacy('wqamfm'), wwl: audacy('wwlam'),
  kwfn: audacy('kwfnfm'), kgmz: audacy('kgmzfm'), kcbsfm: audacy('kcbsfm'), wwj: audacy('wwjam'), wzgc: audacy('wzgcfm'),
  thefan1067: audacy('wjfkfm'), wmfs: audacy('wmfsfm'),
  koa: iheart(389), kste: iheart(229), kvet: iheart(2185), wdae: iheart(673), wdve: iheart(2017), wiba: iheart(2661),
  winz: iheart(565), wlap: iheart(965), wlw: iheart(1713), woai: iheart(2361), wrfx: iheart(1613), wtam: iheart(1749),
  klac: iheart(189), kysr: iheart(201), kfan: iheart(1209), kbme: iheart(2257), kpoj: iheart(1965), wygm: iheart(601),
  who: iheart(925), foxsports: iheart(4732),
  fanatic: triton('WPENFMAAC'), wgfx: triton('WGFXFMAAC'), altitude: triton('KKSEFMAAC'), wbal: triton('WBALAMAAC'),
  wwls: triton('WWLSAMAAC'), kugn: triton('KUGNAMAAC'), wfnz: triton('WFNZAMAAC'),
  espnny: ['https://live.amperwave.net/manifest/goodkarma-whsqamaac-hlsc.m3u8'],
  khtk: ['https://bonneville.cdnstream1.com/2616_48.aac'], kiro: ['https://bonneville.cdnstream1.com/2642_48.aac'],
  kzns: ['https://bonneville.cdnstream1.com/2706_48.aac'],
  kabz: ['https://oom-signalmedia.streamguys1.com/signalmedia/kabz-aac'], wsb: ['https://oom-cmg.streamguys1.com/atl750/atl750-tunein.mp3'],
  fan590: ['https://rogers-hls.leanstream.co/rogers/tor590.stream/playlist.m3u8'],
  // Listed directly so the stream sees your own connection. Through TuneIn these came back
  // marked with the web server's location (Virginia).
  sportshub: triton('WBZFMAAC'), knbr: triton('KNBRAMAAC'), wjr: triton('WJRAMAAC'), komp: triton('KOMPFMAAC'),
  klin: triton('KLINAMAAC'), wjox: triton('WJOXFMAAC'), wnkt: triton('WNKTFMAAC'), wctc: triton('WCTCAMAAC'),
  wnml: triton('WNMLAMAAC'), wfni: ['https://playerservices.streamtheworld.com/api/livestream-redirect/WIBCHD2.mp3'],
  kmvp: ['https://bonneville.cdnstream1.com/2699_48.aac'],
  espn1000: ['https://live.amperwave.net/manifest/goodkarma-wmvpamaac-hlsc1.m3u8'],
  kspn: ['https://live.amperwave.net/manifest/goodkarma-kspnamaac-hlsc.m3u8'],
  wtmj: ['https://live.amperwave.net/manifest/goodkarma-wtmjamaac-hlsc.m3u8'],
  wdgl: ['https://live.amperwave.net/direct/guaranty-wdglfmaac-ibc1'], wgn: ['https://live.amperwave.net/direct/wgnam-wgnammp3-imc2'],
  espnradio: ['https://live.amperwave.net/direct/espn-network-48', 'https://live.amperwave.net/manifest/espn-network-cloud.m3u8'],
  whcc: ['https://soundmanagement.streamguys1.com/WHCC'], wrsc: ['https://ice23.securenetsystems.net/WRSC'],
};

window.STATIONS = RAW.map(([id, name, dial, city, teams, tunein]) => {
  const [lat, lon] = CITIES[city] || [];
  return { id, name, dial, city, lat, lon, teams, tunein };
}).concat([
  // National networks: no distance, listed last unless a game is on.
  // radio: ESPN's code for the network, used to find the games it broadcasts.
  { id: 'espnradio', name: 'ESPN Radio', dial: 'National', city: 'National network', teams: [], tunein: 'ESPN Radio', radio: 'ERADM' },
  { id: 'foxsports', name: 'Fox Sports Radio', dial: 'National', city: 'National network', teams: [], tunein: 'Fox Sports Radio' },
]).map((s) => ({ ...s, streams: STREAMS[s.id] || [] }));
