/**
 * GTFS / GTFS-RT Adapter Stub
 * Wire official BMRCL / BMTC / KSRTC GTFS static ZIPs and GTFS-RT protobuf feeds here.
 * Keep API keys strictly in environment variables (never expose in frontend JS).
 */

async function fetchLiveVehicles({ operator = 'all' } = {}) {
  const gtfsRtUrl = process.env.GTFS_RT_URL || '';
  const apiKey = process.env.TRANSIT_API_KEY || '';

  if (!gtfsRtUrl) {
    return {
      source: 'demo_simulation',
      operator,
      note: 'Set GTFS_RT_URL and TRANSIT_API_KEY in backend environment to stream live agency vehicles.',
      vehicles: []
    };
  }

  const res = await fetch(gtfsRtUrl, {
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {}
  });
  if (!res.ok) {
    throw new Error(`GTFS-RT upstream returned ${res.status}`);
  }
  const data = await res.json();
  return { source: 'live_gtfs_rt', operator, vehicles: data.vehicles || [] };
}

module.exports = { fetchLiveVehicles };
