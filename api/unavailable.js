// ── unavailable.js — staff CRUD for vehicle blockouts ──
// All routes require a staff token.
//   GET    /api/unavailable                  → list all blockouts
//   GET    /api/unavailable?vehicle=<id>     → list one vehicle's blockouts
//   POST   /api/unavailable                  → add { vehicle_id, start_date, end_date, reason? }
//   DELETE /api/unavailable?id=<uuid>        → remove a single blockout

const db = require('./_supabase.js');
const { requireStaff } = require('./auth.js');

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

module.exports = async function handler(req, res) {
  if (!requireStaff(req, res)) return;

  try {
    if (req.method === 'GET') {
      const filter = {};
      if (req.query.vehicle) filter.vehicle_id = `eq.${req.query.vehicle}`;
      const rows = await db.select('rental_unavailable', {
        filter,
        order: 'start_date.asc'
      });
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      const { vehicle_id, start_date, end_date, reason } = req.body || {};
      if (!vehicle_id || !ISO_DATE.test(start_date) || !ISO_DATE.test(end_date)) {
        return res.status(400).json({ error: 'vehicle_id, start_date (YYYY-MM-DD), end_date (YYYY-MM-DD) required' });
      }
      if (new Date(end_date) < new Date(start_date)) {
        return res.status(400).json({ error: 'end_date must be on or after start_date' });
      }
      const row = await db.insert('rental_unavailable', {
        vehicle_id, start_date, end_date, reason: reason || null
      });
      return res.status(200).json(row[0] || null);
    }

    if (req.method === 'DELETE') {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id required' });
      await db.remove('rental_unavailable', { id: `eq.${id}` });
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[UNAVAIL]', err);
    return res.status(500).json({ error: err.message });
  }
};
