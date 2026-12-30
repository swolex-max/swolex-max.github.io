const fs = require('fs');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '../frontend/index.html'), 'utf8');
const jsMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert(jsMatch, 'Inline app script not found');
const js = jsMatch[1];

const sandbox = `
  const window = { addEventListener: () => {} };
  const localStorage = { getItem: () => null, setItem: () => {} };
  const document = {
    documentElement: { lang: 'en' },
    getElementById: () => ({ textContent: '', innerHTML: '', value: '', classList: { add(){}, remove(){}, toggle(){} } }),
    querySelector: () => ({ textContent: '' }),
    querySelectorAll: () => [],
    body: { classList: { toggle(){}, contains: () => false } }
  };
  ${js.split('// Initialize Leaflet Map')[0]}
  ${js.slice(js.indexOf('const LINE_SEQ = {'), js.indexOf('async function drawRouteOnMap'))}
  module.exports = { STATIONS, LINE_SEQ, LIVE_VEHICLES, getVehicleCoords, computeOptions };
`;

const tmpFile = path.join('/tmp', 'transitmitra_eval.js');
fs.writeFileSync(tmpFile, sandbox);
const { STATIONS, LINE_SEQ, LIVE_VEHICLES, getVehicleCoords, computeOptions } = require(tmpFile);

// 1. Stations integrity
assert(STATIONS.length >= 44, `Expected >=44 stations, got ${STATIONS.length}`);
const ids = new Set(STATIONS.map(s => s.id));
assert.strictEqual(ids.size, STATIONS.length, 'Duplicate station IDs detected');
for (const s of STATIONS) {
  assert(s.lat > 12.6 && s.lat < 13.2 && s.lng > 77.1 && s.lng < 77.9, `Out of bounds coord: ${s.id}`);
}

// 2. Metro line sequence integrity
for (const [ln, seq] of Object.entries(LINE_SEQ)) {
  for (const id of seq) assert(ids.has(id), `Missing station ${id} in ${ln}`);
}

// 3. Live vehicles interpolation integrity
for (const v of LIVE_VEHICLES) {
  for (const p of [0, 0.5, 0.99]) {
    v.progress = p;
    const [lat, lng] = getVehicleCoords(v);
    assert(Number.isFinite(lat) && Number.isFinite(lng), `Invalid position for ${v.id}`);
  }
}

// 4. Cross-line Metro interchanges & Bidadi corridor
const pw = computeOptions('peenya', 'whitefield');
assert(pw.some(o => o.mode === 'Namma Metro' && o.stops.includes('1 interchange')), 'Peenya->Whitefield must interchange at Majestic');

const pe = computeOptions('peenya', 'electronic_city');
assert(pe.some(o => o.mode === 'Namma Metro' && o.stops.includes('1 interchange')), 'Peenya->Electronic City must interchange at RV Road');

const cb = computeOptions('challaghatta', 'bommasandra');
assert(cb.some(o => o.mode === 'Namma Metro' && o.stops.includes('2 interchanges')), 'Challaghatta->Bommasandra must have 2 interchanges');

const mb = computeOptions('majestic', 'bidadi');
assert(mb.some(o => o.mode === 'KSRTC Express' && o.timeMin <= 75), 'Majestic->Bidadi KSRTC highway ETA should be <= 75m');

const kb = computeOptions('ksr_rail', 'bidadi');
assert(kb.some(o => o.mode === 'SWR / MEMU Rail'), 'KSR Bengaluru->Bidadi must offer SWR/MEMU Rail');

assert.strictEqual(computeOptions('peenya', 'peenya').length, 0, 'Same origin & dest must return []');

console.log(`ALL TESTS PASSED: ${STATIONS.length} stations, ${LIVE_VEHICLES.length} vehicles, all routing assertions OK.`);
