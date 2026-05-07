// ── availability.js — public per-vehicle availability ──
// GET /api/availability?vehicle=<id>
//   → { blocked: [ { start, end, reason }, ... ] }
//
// "blocked" combines two sources, both inclusive YYYY-MM-DD:
//   1. rental_unavailable rows (manual blockouts — maintenance, sold, etc.)
//   2. rental_bookings with status in ('pending','confirmed') (live reservations)
//
// The booking widget on vehicle.html consumes this to grey out unavailable
// dates, and /api/booking re-checks the same data server-side before
// auto-confirming a new reservation.

const db = require('./_supabase.js');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const vehicleId = req.query.vehicle;
  if (!vehicleId || typeof vehicleId !== 'string') {
    return res.status(400).json({ error: 'vehicle query param required' });
  }

  try {
    const [unavail, bookings] = await Promise.all([
      db.select('rental_unavailable', {
        filter: { vehicle_id: `eq.${vehicleId}` },
        select: 'start_date,end_date,reason'
      }),
      db.select('rental_bookings', {
        filter: {
          vehicle_id: `eq.${vehicleId}`,
          status: 'in.(pending,confirmed)'
        },
        select: 'start_date,end_date,status'
      })
    ]);

    const blocked = [
      ...unavail.map(r => ({ start: r.start_date, end: r.end_date, reason: 'unavailable' })),
      ...bookings.map(b => ({ start: b.start_date, end: b.end_date, reason: 'booked' }))
    ];

    // Cache briefly at the edge — availability changes when staff confirms,
    // declines, or blocks a date, so 30s is the longest we want stale data.
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(200).json({ vehicle: vehicleId, blocked });
  } catch (err) {
    console.error('[AVAIL]', err);
    return res.status(500).json({ error: err.message });
  }
};
