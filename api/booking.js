// ── booking.js — public reservation intake (auto-confirm vs pending) ──
// POST /api/booking
//
// Receives a reservation from the vehicle.html booking widget. Persists
// to rental_bookings, then decides:
//
//   - If the requested dates don't overlap any rental_unavailable block
//     and don't overlap any pending/confirmed booking → AUTO-CONFIRM:
//       · status = 'confirmed'
//       · create Google Calendar event (best-effort)
//       · send bookingConfirmation email to customer
//
//   - If there IS an overlap → MANUAL:
//       · status = 'pending'
//       · send bookingPending email to customer
//       · staff sees it in /staff and confirms or declines
//
// Either way, send a staff alert with the resolved status.

const db = require('./_supabase.js');
const { TEMPLATES, sendViaSendGrid, STAFF_EMAIL } = require('./email.js');

async function getAccessToken() {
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

// Google Calendar all-day events use EXCLUSIVE end dates
// (Mon→Wed reservation = start: Mon, end: Thu).
function addOneDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

async function createCalendarEvent(booking) {
  if (!process.env.GOOGLE_CALENDAR_ID || !process.env.GOOGLE_CLIENT_ID) return null;
  try {
    const token = await getAccessToken();
    const event = {
      summary: `Rental — ${booking.fullName} · ${booking.vehicleName}`,
      description: [
        `Customer:    ${booking.fullName}`,
        `Email:       ${booking.email}`,
        `Phone:       ${booking.phone || '(not provided)'}`,
        `Vehicle:     ${booking.vehicleName} (${booking.vehicleCategory || '—'})`,
        `Days:        ${booking.days} × $${booking.dailyRate}`,
        `Est. total:  $${Number(booking.totalEstimate || 0).toLocaleString()}`,
        '',
        'Booked via automotivationrentals.com'
      ].join('\n'),
      start: { date: booking.startDate },
      end:   { date: addOneDay(booking.endDate) },
      attendees: [{ email: booking.email, displayName: booking.fullName }],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 },
          { method: 'popup', minutes: 60 }
        ]
      }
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
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Calendar API error: ${err.slice(0, 200)}`);
    }
    return (await res.json()).id;
  } catch (err) {
    console.error('[BOOKING] calendar create failed:', err.message);
    return null;
  }
}

// Returns true if the requested range conflicts with anything in the DB.
// Two date ranges overlap iff start_a <= end_b AND start_b <= end_a.
async function hasConflict(vehicleId, startDate, endDate) {
  try {
    const [unavail, bookings] = await Promise.all([
      db.select('rental_unavailable', {
        filter: {
          vehicle_id: `eq.${vehicleId}`,
          start_date: `lte.${endDate}`,
          end_date:   `gte.${startDate}`
        },
        select: 'id'
      }),
      db.select('rental_bookings', {
        filter: {
          vehicle_id: `eq.${vehicleId}`,
          status: 'in.(pending,confirmed)',
          start_date: `lte.${endDate}`,
          end_date:   `gte.${startDate}`
        },
        select: 'id'
      })
    ]);
    return (unavail.length + bookings.length) > 0;
  } catch (err) {
    // If the DB lookup itself fails, fall back to "treat as conflict" so
    // we don't accidentally double-book during an outage.
    console.error('[BOOKING] conflict check failed, defaulting to pending:', err.message);
    return true;
  }
}

async function sendCustomerEmail(template, b, fromEmail, apiKey) {
  if (!apiKey) return false;
  const data = {
    firstName: (b.fullName || '').split(' ')[0],
    fullName: b.fullName,
    vehicleName: b.vehicleName,
    vehicleCategory: b.vehicleCategory,
    startDate: b.startDate,
    endDate: b.endDate,
    days: b.days,
    dailyRate: b.dailyRate,
    totalEstimate: b.totalEstimate,
    email: b.email
  };
  const tpl = TEMPLATES[template](data);
  try {
    await sendViaSendGrid({
      apiKey, fromEmail,
      toEmail: b.email, toName: b.fullName,
      subject: tpl.subject, html: tpl.html
    });
    return true;
  } catch (e) {
    console.error('[BOOKING] customer email failed:', e.message);
    return false;
  }
}

async function sendStaffAlert(b, status, eventId, fromEmail, apiKey) {
  if (!apiKey) return false;
  const tpl = TEMPLATES.staffNewBooking({
    fullName: b.fullName,
    clientEmail: b.email,
    phone: b.phone,
    vehicleName: b.vehicleName,
    vehicleCategory: b.vehicleCategory,
    startDate: b.startDate,
    endDate: b.endDate,
    days: b.days,
    dailyRate: b.dailyRate,
    totalEstimate: b.totalEstimate,
    eventId
  });
  // Prefix subject with status so the staff inbox makes the urgency obvious.
  const tag = status === 'pending' ? '⚠ PENDING — ' : '';
  try {
    await sendViaSendGrid({
      apiKey, fromEmail,
      toEmail: STAFF_EMAIL, toName: 'Auto-motivation Rentals',
      subject: tag + tpl.subject, html: tpl.html
    });
    return true;
  } catch (e) {
    console.error('[BOOKING] staff email failed:', e.message);
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const b = req.body || {};
  const required = ['vehicleId', 'vehicleName', 'startDate', 'endDate', 'days', 'fullName', 'email', 'phone'];
  for (const k of required) {
    if (!b[k] && b[k] !== 0) return res.status(400).json({ error: `Missing field: ${k}` });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(b.endDate)) {
    return res.status(400).json({ error: 'Invalid date format (expected YYYY-MM-DD)' });
  }
  if (new Date(b.endDate) <= new Date(b.startDate)) {
    return res.status(400).json({ error: 'Return date must be after pickup date' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.FROM_EMAIL || 'noreply@automotivationrentals.com';

  // Insert as pending first; the conflict check decides whether to flip to confirmed.
  // Doing the insert before the check lets a parallel request also see this row in
  // its own conflict scan, which is a simple way to avoid a double-confirm race.
  let bookingId = null;
  try {
    const inserted = await db.insert('rental_bookings', {
      vehicle_id:     b.vehicleId,
      customer_name:  b.fullName,
      customer_email: b.email,
      customer_phone: b.phone,
      start_date:     b.startDate,
      end_date:       b.endDate,
      days:           Number(b.days),
      daily_rate:     Number(b.dailyRate || 0),
      total_estimate: Number(b.totalEstimate || 0),
      status:         'pending'
    });
    bookingId = inserted && inserted[0] && inserted[0].id;
  } catch (err) {
    // DB unavailable. Skip the auto-confirm logic, treat this as a manual case,
    // and rely on the staff email as the durable record.
    console.error('[BOOKING] DB insert failed:', err.message);
  }

  // Check conflicts. If we couldn't insert, we still check so the email can carry
  // the right messaging — but the caller will only see this in the alert email.
  const conflict = await hasConflict(b.vehicleId, b.startDate, b.endDate);

  let status = 'pending';
  let eventId = null;

  if (!conflict) {
    eventId = await createCalendarEvent(b);
    status = 'confirmed';
    if (bookingId) {
      try {
        await db.update('rental_bookings', { id: `eq.${bookingId}` }, {
          status: 'confirmed',
          calendar_event_id: eventId,
          decided_at: new Date().toISOString()
        });
      } catch (err) {
        console.error('[BOOKING] DB confirm-update failed:', err.message);
      }
    }
    await sendCustomerEmail('bookingConfirmation', b, fromEmail, apiKey);
  } else {
    await sendCustomerEmail('bookingPending', b, fromEmail, apiKey);
  }

  await sendStaffAlert(b, status, eventId, fromEmail, apiKey);

  return res.status(200).json({
    ok: true,
    status,                  // 'confirmed' | 'pending'
    bookingId,
    eventId,
    demo: !apiKey
  });
};
