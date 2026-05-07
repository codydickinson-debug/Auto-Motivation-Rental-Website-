// ── _supabase.js — thin Supabase REST wrapper ──
// Used by every rental API endpoint that needs to read/write data.
// We use the service-role key on the server, which bypasses RLS — so the
// rental_* tables can keep RLS enabled and reject any direct anon access.

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANNON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.warn('[SUPABASE] env vars not set — DB calls will fail');
}

async function request(path, { method = 'GET', body = null, prefer = '' } = {}) {
  const url = `${SUPABASE_URL}/rest/v1/${path}`;
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase ${method} ${path} → ${res.status}: ${err.slice(0, 300)}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function buildQuery(filter = {}) {
  // Each filter value is already a PostgREST-style operator string
  // (e.g. { active: 'eq.true', status: 'in.(pending,confirmed)' })
  const parts = Object.entries(filter).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return parts.length ? '?' + parts.join('&') : '';
}

// ── Public helpers ────────────────────────────────────────────
async function select(table, { filter = {}, order = '', limit = null, select: cols = '*' } = {}) {
  const params = { select: cols, ...filter };
  if (order) params.order = order;
  if (limit) params.limit = String(limit);
  return request(table + buildQuery(params));
}

async function insert(table, row) {
  // returning=representation gives us the inserted row(s) back so we can
  // surface generated ids / defaults to callers without a second query.
  return request(table, { method: 'POST', body: row, prefer: 'return=representation' });
}

async function update(table, filter, patch) {
  return request(table + buildQuery(filter), {
    method: 'PATCH',
    body: patch,
    prefer: 'return=representation'
  });
}

async function remove(table, filter) {
  return request(table + buildQuery(filter), { method: 'DELETE' });
}

module.exports = { select, insert, update, remove, request };
