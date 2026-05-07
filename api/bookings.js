// ── bookings.js — staff list + decision endpoint ──
// All routes require a staff token. The public-facing intake stays at
// /api/booking (singular) — this file is the dashboard side.
//
//   GET   /api/bookings                  → list all
//   GET   /api/bookings?status=pending   → filter by status
//   PATCH /api/bookings                  → { id, action: 'confirm' | 'decline' | 'cancel' | 'complete', notes? }
//
// Confirming a previously-pending booking triggers the calendar+email
// side-effects that auto-confirm would have done at submit time.

const db = require('./_supabase.js');
const { requireStaff } = require('./auth.js');
const { TEMPLATES, sendViaSendGrid, STAFF_EMAIL } = require('./email.js');

async function getCalendarToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    }),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) throw new Error(`OAuth token refresh failed: ${res.status}`);
  return (await res.json()).access_token;
}

function addOneDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth()+1).padStart(2,'0')}-${String(dt.getUTCDate()).padStart(2,'0')}`;
}

async function createCalendarEvent(booking) {
  if (!process.env.GOOGLE_CALENDAR_ID || !process.env.GOOGLE_CLIENT_ID) return null;
  try {
    const token = await getCalendarToken();
    const event = {
      summary: `Rental — ${booking.customer_name} · ${booking.vehicle_name || booking.vehicle_id}`,
      description: [
        `Customer: ${booking.customer_name}`,
        `Email:    ${booking.customer_email}`,
        `Phone:    ${booking.customer_phone}`,
        `Vehicle:  ${booking.vehicle_id}`,
        `Days:     ${booking.days} × $${booking.daily_rate}`,
        `Total:    $${booking.total_estimate}`,
        '',
        'Booked via automotivationrentals.com'
      ].join('\n'),
      start: { date: booking.start_date },
      end:   { date: addOneDay(booking.end_date) },
      attendees: [{ email: booking.customer_email, displayName: booking.customer_name }]
    };
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(process.env.GOOGLE_CALENDAR_ID)}/events?sendUpdates=all`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(8000)
      }
    );
    if (!res.ok) throw new Error(`Calendar API ${res.status}`);
    const data = await res.json();
    return data.id;
  } catch (err) {
    console.error('[BOOKINGS] calendar create failed:', err.message);
    return null;
  }
}

async function sendBookingEmail(template, booking) {
  const apiKey = process.env.SENDGRID_API_KEY;
  if (!apiKey) return false;
  const fromEmail = process.env.FROM_EMAIL || 'noreply@automotivationrentals.com';
  const data = {
    firstName: (booking.customer_name || '').split(' ')[0],
    fullName: booking.customer_name,
    vehicleName: booking.vehicle_name || booking.vehicle_id,
    vehicleCategory: booking.vehicle_category,
    startDate: booking.start_date,
    endDate: booking.end_date,
    days: booking.days,
    dailyRate: booking.daily_rate,
    totalEstimate: booking.total_estimate,
    email: booking.customer_email,
    eventId: booking.calendar_event_id
  };
  const tpl = TEMPLATES[template](data);
  try {
    await sendViaSendGrid({
      apiKey, fromEmail,
      toEmail: booking.customer_email,
      toName: booking.customer_name,
      subject: tpl.subject,
      html: tpl.html
    });
    return true;
  } catch (err) {
    console.error('[BOOKINGS] email failed:', err.message);
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (!requireStaff(req, res)) return;

  try {
    if (req.method === 'GET') {
      const filter = {};
      if (req.query.status) filter.status = `eq.${req.query.status}`;
      if (req.query.vehicle) filter.vehicle_id = `eq.${req.query.vehicle}`;
      const rows = await db.select('rental_bookings', {
        filter,
        order: 'created_at.desc'
      });
      return res.status(200).json(rows);
    }

    if (req.method === 'PATCH') {
      const { id, action, notes } = req.body || {};
      if (!id || !action) return res.status(400).json({ error: 'id and action required' });

      const existing = (await db.select('rental_bookings', {
        filter: { id: `eq.${id}` }
      }))[0];
      if (!existing) return res.status(404).json({ error: 'Booking not found' });

      const patch = { decided_at: new Date().toISOString() };
      if (notes !== undefined) patch.notes = notes;

      if (action === 'confirm') {
        // Idempotent calendar create — only if we don't already have an event.
        if (!existing.calendar_event_id) {
          const eventId = await createCalendarEvent(existing);
          if (eventId) patch.calendar_event_id = eventId;
        }
        patch.status = 'confirmed';
        await sendBookingEmail('bookingConfirmation', { ...existing, ...patch });
      } else if (action === 'decline') {
        patch.status = 'declined';
        // Best-effort decline notice — don't fail the API call if email fails.
        if (TEMPLATES.bookingDeclined) {
          await sendBookingEmail('bookingDeclined', { ...existing, ...patch });
        }
      } else if (action === 'cancel') {
        patch.status = 'cancelled';
      } else if (action === 'complete') {
        patch.status = 'completed';
      } else {
        return res.status(400).json({ error: 'action must be confirm, decline, cancel, or complete' });
      }

      const updated = await db.update('rental_bookings', { id: `eq.${id}` }, patch);
      return res.status(200).json(updated[0] || null);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[BOOKINGS]', err);
    return res.status(500).json({ error: err.message });
  }
};
