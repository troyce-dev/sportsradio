// Station list. Edit this file to add stations, fix a team, or change a stream.
//
//   id       unique short id (also used to remember custom stream URLs)
//   name     what the app shows
//   dial     frequency / call letters
//   city     city of license, shown under the name
//   lat/lon  used to measure distance to Boston (national networks: leave out)
//   teams    teams whose games this station carries. Each is [league, ESPN team name].
//            league is one of the keys in LEAGUES below.
//   state    US state, helps pick the right stream when names repeat
//   search   name to look up on radio-browser.info to find a live stream
//   stream   (optional) a known direct stream URL, tried first
//   site     the station's own listen page, always offered as a backup
//
// Team carriage changes over time. If a game is on a different station,
// move the team here.

window.LEAGUES = {
  nfl:  { label: 'NFL', path: 'football/nfl' },
  nba:  { label: 'NBA', path: 'basketball/nba' },
  nhl:  { label: 'NHL', path: 'hockey/nhl' },
  mlb:  { label: 'MLB', path: 'baseball/mlb' },
  mls:  { label: 'MLS', path: 'soccer/usa.1' },
};

window.BOSTON = { lat: 42.3601, lon: -71.0589 };

window.STATIONS = [
  {
    id: 'sportshub', state: 'Massachusetts', name: '98.5 The Sports Hub', dial: 'WBZ-FM 98.5', city: 'Boston, MA',
    lat: 42.3601, lon: -71.0589,
    teams: [['nfl', 'New England Patriots'], ['nba', 'Boston Celtics'], ['nhl', 'Boston Bruins'], ['mls', 'New England Revolution']],
    search: 'Sports Hub', site: 'https://985thesportshub.com/listen-live/',
  },
  {
    id: 'weei', state: 'Massachusetts', name: 'WEEI 93.7', dial: 'WEEI-FM 93.7', city: 'Boston, MA',
    lat: 42.3601, lon: -71.0589,
    teams: [['mlb', 'Boston Red Sox']],
    search: 'WEEI', stream: 'https://live.amperwave.net/direct/audacy-weeifmaac-imc',
    site: 'https://www.audacy.com/weei',
  },
  {
    id: 'weei1440', state: 'Massachusetts', name: 'WEEI 1440 Worcester', dial: 'WVEI 1440 AM', city: 'Worcester, MA',
    lat: 42.2626, lon: -71.8023,
    teams: [['mlb', 'Boston Red Sox']],
    search: 'WVEI', site: 'https://www.audacy.com/weei',
  },
  {
    id: 'wzei', state: 'New Hampshire', name: 'WEEI 101.5 Lakes Region', dial: 'WZEI 101.5', city: 'Meredith, NH',
    lat: 43.6576, lon: -71.5001,
    teams: [['mlb', 'Boston Red Sox']],
    search: 'WZEI', site: 'https://www.audacy.com/weei/network-stations',
  },
  {
    id: 'wwbb', state: 'Rhode Island', name: 'WEEI Providence', dial: 'WWBB', city: 'Providence, RI',
    lat: 41.824, lon: -71.4128,
    teams: [['mlb', 'Boston Red Sox']],
    search: 'WWBB', site: 'https://www.audacy.com/weei/network-stations',
  },
  {
    id: 'wwei', state: 'Massachusetts', name: 'WEEI 105.5 Springfield', dial: 'WWEI 105.5', city: 'Springfield, MA',
    lat: 42.1015, lon: -72.5898,
    teams: [['mlb', 'Boston Red Sox']],
    search: 'WWEI', site: 'https://www.audacy.com/weei/network-stations',
  },
  {
    id: 'espn979', state: 'Connecticut', name: '97.9 ESPN Hartford', dial: 'WUCS 97.9', city: 'Hartford, CT',
    lat: 41.7658, lon: -72.6734,
    teams: [],
    search: '97.9 ESPN', site: 'https://www.espn979.com/',
  },
  {
    id: 'wfan', state: 'New York', name: 'WFAN Sports Radio', dial: '660 AM / 101.9 FM', city: 'New York, NY',
    lat: 40.7128, lon: -74.006,
    teams: [['mlb', 'New York Yankees'], ['nfl', 'New York Giants']],
    search: 'WFAN', site: 'https://www.audacy.com/wfan',
  },
  {
    id: 'espnny', state: 'New York', name: 'ESPN New York 880', dial: 'WHSQ 880 AM', city: 'New York, NY',
    lat: 40.7128, lon: -74.006,
    teams: [['mlb', 'New York Mets'], ['nfl', 'New York Jets'], ['nba', 'New York Knicks'], ['nhl', 'New York Rangers']],
    search: 'ESPN New York', site: 'https://www.espn.com/radio/',
  },
  // National networks (no distance; listed after the local stations)
  { id: 'espnradio', name: 'ESPN Radio', dial: 'National', city: 'National network', teams: [], search: 'ESPN Radio', site: 'https://www.espn.com/radio/' },
  { id: 'foxsports', name: 'Fox Sports Radio', dial: 'National', city: 'National network', teams: [], search: 'Fox Sports Radio', site: 'https://www.foxsportsradio.com/' },
  { id: 'infinity', name: 'Infinity Sports Network', dial: 'National', city: 'National network', teams: [], search: 'Infinity Sports Network', site: 'https://www.audacy.com/stations/infinitysportsnetwork' },
];
