// ── fleet.js — public fleet read + staff write ──
// GET   /api/fleet              → list active vehicles, edge-cached 60s
// GET   /api/fleet?all=1        → list everything (staff token required)
// POST  /api/fleet              → upsert one vehicle (staff token required)
// DELETE /api/fleet?id=xxx      → soft-delete (sets active=false) (staff)

const db = require('./_supabase.js');
const { requireStaff } = require('./auth.js');

// Fields the dashboard is allowed to send. We allow-list rather than spread the
// whole body so a malicious client can't sneak in created_at, id collisions on
// other rows, etc.
const WRITABLE = [
  'id','name','model','category','price','seats','color','blurb',
  'card_specs','detail_specs','active','display_order'
];

function pickWritable(body) {
  const out = {};
  for (const k of WRITABLE) if (body[k] !== undefined) out[k] = body[k];
  return out;
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const includeInactive = req.query.all === '1';
      if (includeInactive && !requireStaff(req, res)) return;
      const filter = includeInactive ? {} : { active: 'eq.true' };
      const rows = await db.select('rental_vehicles', {
        filter,
        order: 'display_order.asc'
      });
      // Edge cache for 60s; serve stale up to 2min while revalidating in background.
      // Public read only — staff `?all=1` is uncached because it requires auth.
      if (!includeInactive) {
        res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
      } else {
        res.setHeader('Cache-Control', 'private, no-store');
      }
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      if (!requireStaff(req, res)) return;
      const row = pickWritable(req.body || {});
      if (!row.id) return res.status(400).json({ error: 'id required' });
      row.updated_at = new Date().toISOString();
      const result = await db.request(
        'rental_vehicles?on_conflict=id',
        {
          method: 'POST',
          body: row,
          prefer: 'resolution=merge-duplicates,return=representation'
        }
      );
      return res.status(200).json(result[0] || null);
    }

    if (req.method === 'DELETE') {
      if (!requireStaff(req, res)) return;
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id required' });
      // Soft delete — keep historical bookings intact and reversible.
      const out = await db.update('rental_vehicles', { id: `eq.${id}` }, {
        active: false,
        updated_at: new Date().toISOString()
      });
      return res.status(200).json(out[0] || null);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[FLEET]', err);
    return res.status(500).json({ error: err.message });
  }
};
