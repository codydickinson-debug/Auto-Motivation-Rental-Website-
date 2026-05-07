// ── email.js — SendGrid email API for Auto-motivation Rentals ──
// Templates for:
//   - contactForm        (client sends a contact-form submission → goes to staff inbox)
//   - contactAck         (auto-reply to client confirming we got their message)
//   - bookingConfirmation (sent to client after they reserve a vehicle — also called by /api/booking)
//   - staffNewBooking    (sent to staff inbox when a booking comes in — also called by /api/booking)
//
// Required env vars: SENDGRID_API_KEY, FROM_EMAIL.
// Without keys, runs in demo mode (logs to console, returns ok:true).

const STAFF_EMAIL = 'automotivationent@gmail.com';
const STAFF_PHONE = '(954) 914-3862';

// Brand palette for email. Mirrors the site's "Sun-bleached Coastal" theme —
// warm cream backgrounds, deep ocean teal as the brand anchor, sunset coral
// as the accent. The legacy `red`/`redDeep` keys are kept (now mapped to coral
// values) so existing template references work unchanged.
const BRAND = {
  name: 'Auto-motivation Rentals',
  city: 'Pompano Beach, FL',
  primary: '#0e3a3a',     // ocean teal (anchor / dark areas)
  primaryDeep: '#0a2a2a',
  accent: '#e8703f',      // sunset coral
  red: '#e8703f',         // alias of accent — keeps legacy refs working
  redDeep: '#d05a2e',     // alias of accent-deep
  ink: '#0e3a3a',         // body header anchor — was near-black, now teal
  paper: '#ffffff',
  cream: '#fbf7f1',
  muted: '#6b7480',
  mutedSoft: '#a4abb3',
  border: '#e8e0d2',
  green: '#2f9b5f',
  greenSoft: '#e6f2eb'
};

function header() {
  return `
    <tr><td style="padding:0;">
      <div style="background:${BRAND.ink};padding:30px 40px;border-bottom:3px solid ${BRAND.accent};">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;font-style:italic;font-weight:600;color:${BRAND.paper};letter-spacing:-0.01em;line-height:1;">
          <span style="display:inline-block;width:8px;height:8px;background:${BRAND.accent};border-radius:50%;margin-right:12px;vertical-align:middle;"></span>Auto-motivation <span style="color:${BRAND.accent};">Rentals</span>
        </div>
        <div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:11px;color:rgba(255,255,255,0.65);margin-top:10px;letter-spacing:0.16em;text-transform:uppercase;">
          Premium car rentals · Pompano Beach, FL
        </div>
      </div>
    </td></tr>`;
}

function footer() {
  return `
    <tr><td style="padding:28px 40px 36px;">
      <div style="border-top:1px solid ${BRAND.border};padding-top:22px;font-family:-apple-system,'Segoe UI',sans-serif;font-size:12px;color:${BRAND.mutedSoft};line-height:1.7;">
        Auto-motivation Enterprises &middot; ${BRAND.city}<br>
        Reply to this email or call us at ${STAFF_PHONE}.
      </div>
    </td></tr>`;
}

function shell(inner) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;width:100%;background:${BRAND.paper};border:1px solid ${BRAND.border};border-radius:14px;overflow:hidden;">
${inner}
</table>
</td></tr></table></body></html>`;
}

function button(href, label, opts = {}) {
  const bg = opts.bg || BRAND.red;
  const color = opts.color || BRAND.cream;
  return `<a href="${href}" style="display:inline-block;background:${bg};color:${color};font-family:-apple-system,'Segoe UI',sans-serif;font-size:14px;font-weight:600;padding:13px 28px;border-radius:8px;text-decoration:none;letter-spacing:0.01em;">${label}</a>`;
}

const TEMPLATES = {
  // ── Contact form: auto-reply to client ─────────────────────────
  contactAck: (d) => ({
    subject: `We got your message — Auto-motivation Rentals`,
    html: shell(`${header()}
<tr><td style="padding:28px 40px 0;">
<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:14px;">Thanks for reaching out${d.name ? ', ' + d.name.split(' ')[0] : ''}.</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:15px;color:${BRAND.muted};line-height:1.7;margin:0 0 20px;">We got your note and someone from the team will be back to you shortly — usually within an hour during business hours. If it's urgent, just call or text us.</p>
</td></tr>
${d.message ? `<tr><td style="padding:0 40px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-left:3px solid ${BRAND.red};border-radius:0 8px 8px 0;"><tr><td style="padding:16px 20px;">
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.mutedSoft};margin-bottom:8px;">Your message</div>
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:14px;color:${BRAND.ink};line-height:1.65;white-space:pre-wrap;">${escapeHtml(d.message)}</div>
</td></tr></table>
</td></tr>` : ''}
<tr><td style="padding:0 40px 12px;">${button('tel:+19549143862', 'Call us — ' + STAFF_PHONE, { bg: BRAND.red, color: BRAND.paper })}</td></tr>
${footer()}`)
  }),

  // ── Contact form: alert to staff inbox ─────────────────────────
  staffNewContact: (d) => ({
    subject: `📬 Contact form: ${d.subject || 'New message'} — ${d.name || 'unknown'}`,
    html: shell(`${header()}
<tr><td style="padding:24px 40px 0;">
<div style="font-family:Georgia,serif;font-size:22px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:6px;">New contact form submission</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:14px;color:${BRAND.muted};line-height:1.6;margin:0 0 18px;">${d.name || 'Someone'} just submitted a message via the contact page.</p>
</td></tr>
<tr><td style="padding:0 40px 18px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-radius:10px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:13px;">
<tr><td style="padding:5px 0;color:${BRAND.muted};width:30%;">Name</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.name || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Email</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.clientEmail || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Phone</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.phone || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Subject</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.subject || '—')}</td></tr>
</table>
${d.message ? `<div style="margin-top:14px;padding-top:14px;border-top:1px solid ${BRAND.border};font-family:-apple-system,'Segoe UI',sans-serif;font-size:13px;color:${BRAND.ink};line-height:1.65;white-space:pre-wrap;"><strong>Message:</strong><br>${escapeHtml(d.message)}</div>` : ''}
</td></tr></table>
</td></tr>
${footer()}`)
  }),

  // ── Booking confirmation (also called from /api/booking) ────────
  bookingConfirmation: (d) => ({
    subject: `Reservation confirmed — ${d.vehicleName} (${d.startDate} → ${d.endDate})`,
    html: shell(`${header()}
<tr><td style="padding:28px 40px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.greenSoft};border-radius:10px;margin-bottom:20px;"><tr><td style="padding:16px 20px;">
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.green};margin-bottom:4px;">✓ Reservation Received</div>
<div style="font-family:Georgia,serif;font-size:15px;color:${BRAND.ink};font-weight:600;">${d.vehicleName} — ${d.days} day${d.days === 1 ? '' : 's'}</div>
</td></tr></table>
<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:14px;">You're all set${d.firstName ? ', ' + d.firstName : ''}.</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:15px;color:${BRAND.muted};line-height:1.7;margin:0 0 22px;">We've got your reservation. Someone from our team will follow up shortly with pickup details and any final paperwork. If you need anything in the meantime, just reply or call.</p>
</td></tr>
<tr><td style="padding:0 40px 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-radius:10px;"><tr><td style="padding:22px 26px;">
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.mutedSoft};margin-bottom:14px;">Your Reservation</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:14px;">
<tr><td style="padding:6px 0;color:${BRAND.muted};width:45%;">Vehicle</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">${escapeHtml(d.vehicleName)}</td></tr>
<tr><td style="padding:6px 0;color:${BRAND.muted};">Category</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">${escapeHtml(d.vehicleCategory || '—')}</td></tr>
<tr><td style="padding:6px 0;color:${BRAND.muted};">Pickup</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">${escapeHtml(d.startDate)}</td></tr>
<tr><td style="padding:6px 0;color:${BRAND.muted};">Return</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">${escapeHtml(d.endDate)}</td></tr>
<tr><td style="padding:6px 0;color:${BRAND.muted};">Days</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">${d.days}</td></tr>
<tr><td style="padding:6px 0;color:${BRAND.muted};">Daily rate</td><td style="padding:6px 0;color:${BRAND.ink};font-weight:600;text-align:right;">$${Number(d.dailyRate).toLocaleString()}</td></tr>
<tr><td style="padding:10px 0 0;color:${BRAND.ink};font-weight:700;font-size:15px;border-top:2px solid ${BRAND.border};">Estimated total</td><td style="padding:10px 0 0;color:${BRAND.red};font-weight:700;font-size:16px;text-align:right;border-top:2px solid ${BRAND.border};">$${Number(d.totalEstimate || 0).toLocaleString()}</td></tr>
</table>
<div style="margin-top:10px;font-family:-apple-system,'Segoe UI',sans-serif;font-size:11px;color:${BRAND.mutedSoft};line-height:1.5;">Estimate includes ~8.5% taxes &amp; fees. Final amount confirmed at pickup.</div>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-left:3px solid ${BRAND.red};border-radius:0 8px 8px 0;"><tr><td style="padding:16px 20px;">
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.red};margin-bottom:6px;">Bring to pickup</div>
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:13px;color:${BRAND.muted};line-height:1.7;">
Valid driver's license · Credit card in your name · Proof of insurance
</div>
</td></tr></table>
</td></tr>
${footer()}`)
  }),

  // ── Booking received but pending staff approval (date conflict) ──
  bookingPending: (d) => ({
    subject: `Reservation request received — ${d.vehicleName} (${d.startDate} → ${d.endDate})`,
    html: shell(`${header()}
<tr><td style="padding:28px 40px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-left:3px solid ${BRAND.red};border-radius:0 8px 8px 0;margin-bottom:20px;"><tr><td style="padding:16px 20px;">
<div style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.red};margin-bottom:4px;">Pending review</div>
<div style="font-family:Georgia,serif;font-size:15px;color:${BRAND.ink};font-weight:600;">${d.vehicleName} — ${d.days} day${d.days === 1 ? '' : 's'}</div>
</td></tr></table>
<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:14px;">We've got your request${d.firstName ? ', ' + d.firstName : ''}.</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:15px;color:${BRAND.muted};line-height:1.7;margin:0 0 22px;">There may be a scheduling conflict on those dates, so a real person needs to look at this before we confirm. We'll be in touch shortly — usually within an hour during business hours — to either confirm your reservation or suggest alternatives.</p>
</td></tr>
<tr><td style="padding:0 40px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-radius:10px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:13px;">
<tr><td style="padding:5px 0;color:${BRAND.muted};width:32%;">Vehicle</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.vehicleName)}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Pickup</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.startDate)}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Return</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.endDate)}</td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 12px;">${button('tel:+19549143862', 'Call us — ' + STAFF_PHONE, { bg: BRAND.red, color: BRAND.paper })}</td></tr>
${footer()}`)
  }),

  // ── Booking declined (sent on staff decline) ───────────────────
  bookingDeclined: (d) => ({
    subject: `Update on your reservation — ${d.vehicleName}`,
    html: shell(`${header()}
<tr><td style="padding:28px 40px 0;">
<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:14px;">About your reservation${d.firstName ? ', ' + d.firstName : ''}.</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:15px;color:${BRAND.muted};line-height:1.7;margin:0 0 18px;">Unfortunately we aren't able to fulfill your request for the ${escapeHtml(d.vehicleName)} on ${escapeHtml(d.startDate)} → ${escapeHtml(d.endDate)} — that vehicle is unavailable for those dates.</p>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:15px;color:${BRAND.muted};line-height:1.7;margin:0 0 22px;">If you have flexibility on dates or are open to a similar vehicle, just reply to this email or call us — we'd love to help you find something that works.</p>
</td></tr>
<tr><td style="padding:0 40px 12px;">${button('tel:+19549143862', 'Call us — ' + STAFF_PHONE, { bg: BRAND.red, color: BRAND.paper })}</td></tr>
${footer()}`)
  }),

  // ── Internal staff notification when a booking comes in ────────
  staffNewBooking: (d) => ({
    subject: `🚗 New reservation: ${d.fullName} — ${d.vehicleName} (${d.startDate} → ${d.endDate})`,
    html: shell(`${header()}
<tr><td style="padding:24px 40px 0;">
<div style="font-family:Georgia,serif;font-size:22px;font-weight:700;color:${BRAND.ink};line-height:1.3;margin-bottom:6px;">New reservation</div>
<p style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:14px;color:${BRAND.muted};line-height:1.6;margin:0 0 16px;">${escapeHtml(d.fullName || 'Someone')} just reserved <strong>${escapeHtml(d.vehicleName)}</strong> for ${d.days} day${d.days === 1 ? '' : 's'}.</p>
</td></tr>
<tr><td style="padding:0 40px 18px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.cream};border-radius:10px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:-apple-system,'Segoe UI',sans-serif;font-size:13px;">
<tr><td style="padding:5px 0;color:${BRAND.muted};width:32%;">Customer</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.fullName || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Email</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.clientEmail || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Phone</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.phone || '—')}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Vehicle</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.vehicleName)} (${escapeHtml(d.vehicleCategory || '—')})</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Pickup</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.startDate)}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Return</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${escapeHtml(d.endDate)}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Days × rate</td><td style="padding:5px 0;color:${BRAND.ink};font-weight:600;">${d.days} × $${d.dailyRate}</td></tr>
<tr><td style="padding:5px 0;color:${BRAND.muted};">Est. total</td><td style="padding:5px 0;color:${BRAND.red};font-weight:700;">$${Number(d.totalEstimate || 0).toLocaleString()}</td></tr>
${d.eventId ? `<tr><td style="padding:5px 0;color:${BRAND.muted};">Calendar event</td><td style="padding:5px 0;color:${BRAND.ink};font-family:monospace;font-size:11px;">${escapeHtml(d.eventId)}</td></tr>` : ''}
</table>
</td></tr></table>
</td></tr>
${footer()}`)
  })
};

function escapeHtml(s) {
  if (s === undefined || s === null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendViaSendGrid(opts) {
  const { apiKey, fromEmail, toEmail, toName, subject, html } = opts;
  const plainText = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: toEmail, name: toName || toEmail }] }],
      from: { email: fromEmail, name: 'Auto-motivation Rentals' },
      reply_to: { email: STAFF_EMAIL, name: 'Auto-motivation Rentals' },
      subject,
      content: [
        { type: 'text/plain', value: plainText },
        { type: 'text/html', value: html }
      ]
    })
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`SendGrid ${res.status}: ${detail.slice(0, 200)}`);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.FROM_EMAIL || 'noreply@automotivationrentals.com';

  // Body shape: { type: 'contactForm' | 'bookingConfirmation' | ..., data: {...} }
  const { type, data } = req.body || {};
  if (!type || typeof type !== 'string') return res.status(400).json({ error: 'Missing template type' });
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Missing data' });

  // Special composite type — contactForm — sends BOTH the staff alert and client auto-reply.
  if (type === 'contactForm') {
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }
    if (!data.message || typeof data.message !== 'string' || !data.message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Persist to the dashboard inbox FIRST. Lead capture beats email delivery —
    // if SendGrid is rate-limited or down, we still see the message in /staff.
    try {
      const db = require('./_supabase.js');
      await db.insert('rental_contacts', {
        name:    data.name || '',
        email:   data.email,
        phone:   data.phone || null,
        message: (data.subject ? `[${data.subject}] ` : '') + data.message
      });
    } catch (e) {
      console.error('[CONTACT] DB persist failed (continuing with email):', e.message);
    }

    if (!apiKey) {
      console.log('[CONTACT DEMO]', { name: data.name, email: data.email, subject: data.subject, message: data.message });
      return res.status(200).json({ ok: true, demo: true });
    }

    const payload = {
      name: data.name,
      clientEmail: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message
    };
    const staffTpl = TEMPLATES.staffNewContact(payload);
    const clientTpl = TEMPLATES.contactAck({ ...payload, name: data.name, message: data.message });

    try {
      // Staff alert first — that's the one we can't lose.
      await sendViaSendGrid({ apiKey, fromEmail, toEmail: STAFF_EMAIL, toName: 'Auto-motivation Rentals', subject: staffTpl.subject, html: staffTpl.html });
      // Client ack is best-effort — don't block on it.
      try {
        await sendViaSendGrid({ apiKey, fromEmail, toEmail: data.email, toName: data.name, subject: clientTpl.subject, html: clientTpl.html });
      } catch (e) {
        console.warn('[CONTACT] client ack failed (staff alert went through):', e.message);
      }
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: 'Email failed', detail: err.message });
    }
  }

  // Generic single-template send (data.email = recipient).
  const template = TEMPLATES[type];
  if (!template) return res.status(400).json({ error: 'Unknown template type' });

  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    return res.status(400).json({ error: 'Invalid recipient email' });
  }

  if (!apiKey) {
    console.log('[EMAIL DEMO]', type, '→', data.email);
    return res.status(200).json({ ok: true, demo: true });
  }

  const { subject, html } = template(data);
  try {
    await sendViaSendGrid({ apiKey, fromEmail, toEmail: data.email, toName: data.firstName ? `${data.firstName} ${data.lastName || ''}`.trim() : data.name, subject, html });
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Email failed', detail: err.message });
  }
};

module.exports.TEMPLATES = TEMPLATES;
module.exports.sendViaSendGrid = sendViaSendGrid;
module.exports.STAFF_EMAIL = STAFF_EMAIL;
