# TransitMitra — Production Starter Package

## Structure
- `frontend/index.html` — Ready-to-deploy web app with **English / Kannada (`EN / ಕನ್ನಡ`)** toggle, `aria-live` accessibility, **Satellite/Street** map, **Green/Purple/Yellow** Namma Metro interchanges, **Bidadi/Ramanagara** corridor, simulated **BMTC/KSRTC/Private Contract** live radar, **Saved Routes**, and interactive **Community Reports**.
- `backend/server.js` — Node.js/Express starter API:
  - `GET /api/reports`, `POST /api/reports`, `PATCH /api/reports/:id/upvote`, `PATCH /api/reports/:id/resolve`
  - `GET /api/route?coords=lng,lat;lng,lat` (1-hour cached OSRM road-routing proxy)
  - `GET /api/live-vehicles` (GTFS-RT adapter stub)
- `backend/db/schema.sql` — PostgreSQL/SQLite schema for stops, community reports, and saved routes.
- `tests/routing.test.js` — Automated Node.js test suite (`node tests/routing.test.js`).

## Quick Start
```bash
# Run automated routing & data tests
node tests/routing.test.js

# Start the backend API starter
cd backend
npm install
npm start
```

## Connecting Live Feeds Later
Set `GTFS_RT_URL` and `TRANSIT_API_KEY` in your backend environment once you obtain official BMRCL/BMTC/KSRTC or private shuttle GPS feed access. Never put API keys in `frontend/index.html`.
