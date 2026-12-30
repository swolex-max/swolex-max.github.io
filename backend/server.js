const express = require('express');
const cors = require('cors');
const { fetchLiveVehicles } = require('./services/gtfsAdapter');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Simple in-memory store (swap with PostgreSQL/SQLite using db/schema.sql in production)
let reports = [
  {
    id: 'r1',
    stationId: 'basaveshwara',
    stationName: 'Basaveshwara Bus Station',
    type: 'Signage / Timetable',
    severity: 'Suggestion',
    note: 'Adding live KSRTC bay numbers inside the feeder walkway would speed up transfers.',
    votes: 3,
    resolved: false,
    date: 'Dec 29, 2026'
  }
];

// In-memory TTL cache for OSRM road geometry proxy (1 hour TTL)
const routeCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000;

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'transitmitra-backend' });
});

app.get('/api/reports', (_req, res) => {
  res.json({ reports });
});

app.post('/api/reports', (req, res) => {
  const { stationId, stationName, type, severity, note } = req.body || {};
  if (!stationId || !stationName || !note || String(note).trim().length < 5) {
    return res.status(400).json({ error: 'stationId, stationName, and a note (min 5 chars) are required.' });
  }
  const created = {
    id: 'r_' + Date.now(),
    stationId: String(stationId),
    stationName: String(stationName),
    type: String(type || 'General'),
    severity: ['Needs Attention', 'Out of Service', 'Suggestion'].includes(severity) ? severity : 'Needs Attention',
    note: String(note).trim().slice(0, 500),
    votes: 0,
    resolved: false,
    date: new Date().toISOString().slice(0, 10)
  };
  reports.unshift(created);
  res.status(201).json(created);
});

app.patch('/api/reports/:id/upvote', (req, res) => {
  const r = reports.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Report not found' });
  r.votes += 1;
  res.json(r);
});

app.patch('/api/reports/:id/resolve', (req, res) => {
  const r = reports.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Report not found' });
  r.resolved = !r.resolved;
  res.json(r);
});

app.get('/api/route', async (req, res) => {
  const { coords } = req.query; // format: lng,lat;lng,lat
  if (!coords) return res.status(400).json({ error: 'Missing coords query parameter (lng,lat;lng,lat)' });
  const hit = routeCache.get(coords);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return res.json({ cached: true, geometry: hit.geometry });
  }
  try {
    const upstream = await fetch(`https://router.project-osrm.org/route/v1/driving/${encodeURIComponent(coords)}?overview=full&geometries=geojson`);
    if (!upstream.ok) return res.status(502).json({ error: 'Upstream routing error' });
    const data = await upstream.json();
    const geometry = data?.routes?.[0]?.geometry?.coordinates?.map(c => [c[1], c[0]]) || [];
    routeCache.set(coords, { ts: Date.now(), geometry });
    res.json({ cached: false, geometry });
  } catch (err) {
    res.status(502).json({ error: 'Unable to reach OSRM routing service' });
  }
});

app.get('/api/live-vehicles', async (req, res) => {
  try {
    const result = await fetchLiveVehicles({ operator: req.query.operator || 'all' });
    res.json(result);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TransitMitra backend listening on http://localhost:${PORT}`);
});
