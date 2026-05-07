// ── seed-fleet.js — one-shot import of fleet-data.js into Supabase ──
// Run locally once after the schema is applied. Reads public/fleet-data.js,
// upserts every entry into rental_vehicles. Safe to re-run: existing rows
// are updated by primary key.
//
// Usage:
//   node scripts/seed-fleet.js
//
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell env
// (vercel env pull --environment=production .env.production.local — then
// `set -a; source .env.production.local; set +a` on bash, or the PowerShell
// equivalent).

const path = require('path');
const fs   = require('fs');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env. Aborting.');
  process.exit(1);
}

// fleet-data.js declares `var FLEET = [...]`. Eval it in a tiny sandbox to
// pull the array out without needing it to be a real ES module.
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'fleet-data.js'), 'utf8');
const sandbox = {};
new Function('sandbox', src + '\nsandbox.FLEET = FLEET;')(sandbox);
const FLEET = sandbox.FLEET;
console.log(`Loaded ${FLEET.length} vehicles from fleet-data.js`);

const rows = FLEET.map((v, i) => ({
  id:            v.id,
  name:          v.name,
  model:         v.model,
  category:      v.category,
  price:         v.price,
  seats:         v.seats,
  color:         v.color,
  blurb:         v.blurb,
  card_specs:    v.cardSpecs || [],
  detail_specs:  v.detailSpecs || {},
  active:        true,
  display_order: i
}));

(async () => {
  // Upsert via PostgREST: Prefer: resolution=merge-duplicates with on_conflict=id
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rental_vehicles?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify(rows)
  });
  if (!res.ok) {
    console.error(`Seed failed: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  const out = await res.json();
  console.log(`Upserted ${out.length} rows into rental_vehicles. Done.`);
})().catch(err => { console.error(err); process.exit(1); });
