// ── contacts.js — staff inbox for contact-form submissions ──
// All routes require a staff token. New submissions land here via the
// public POST /api/email (type=contactForm) flow, which writes to
// rental_contacts on the way out.
//
//   GET   /api/contacts                  → list all (newest first)
//   GET   /api/contacts?status=new       → filter by status
//   PATCH /api/contacts                  → { id, status?: 'new'|'handled', handled_note? }

const db = require('./_supabase.js');
const { requireStaff } = require('./auth.js');

module.exports = async function handler(req, res) {
  if (!requireStaff(req, res)) return;

  try {
    if (req.method === 'GET') {
      const filter = {};
      if (req.query.status) filter.status = `eq.${req.query.status}`;
      const rows = await db.select('rental_contacts', {
        filter,
        order: 'created_at.desc'
      });
      return res.status(200).json(rows);
    }

    if (req.method === 'PATCH') {
      const { id, status, handled_note } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const patch = {};
      if (status) {
        if (!['new','handled'].includes(status)) {
          return res.status(400).json({ error: 'status must be new or handled' });
        }
        patch.status = status;
        patch.handled_at = status === 'handled' ? new Date().toISOString() : null;
      }
      if (handled_note !== undefined) patch.handled_note = handled_note;
      const updated = await db.update('rental_contacts', { id: `eq.${id}` }, patch);
      return res.status(200).json(updated[0] || null);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[CONTACTS]', err);
    return res.status(500).json({ error: err.message });
  }
};
