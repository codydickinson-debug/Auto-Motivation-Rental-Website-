// ── fleet-loader.js ─────────────────────────────────────────────
// Resolves window.fleetReady with the active fleet, ready for render.
// Source preference:
//   1. /api/fleet  (live data from rental_vehicles, edge-cached 60s)
//   2. window.FLEET as already populated by fleet-data.js (offline fallback)
//
// Each consuming page should:
//   <script src="fleet-data.js"></script>     <!-- seeds window.FLEET as fallback -->
//   <script src="fleet-loader.js"></script>   <!-- overrides FLEET with live data -->
//   <script>window.fleetReady.then(runApp);</script>
//
// We normalize snake_case (DB) → camelCase (legacy) so existing render code
// that reads v.cardSpecs / v.detailSpecs keeps working without edits.
(function () {
  function normalize(v) {
    return Object.assign({}, v, {
      cardSpecs:   v.cardSpecs   || v.card_specs   || [],
      detailSpecs: v.detailSpecs || v.detail_specs || {}
    });
  }

  window.fleetReady = (async function () {
    try {
      const res = await fetch('/api/fleet');
      if (!res.ok) throw new Error('fleet api ' + res.status);
      const rows = await res.json();
      // Empty response = DB hasn't been seeded yet — fall back to bundled JSON.
      if (!Array.isArray(rows) || !rows.length) throw new Error('empty fleet from api');
      window.FLEET = rows.filter(v => v.active !== false).map(normalize);
    } catch (err) {
      console.warn('[fleet] /api/fleet unavailable, using fleet-data.js fallback:', err.message);
      window.FLEET = (window.FLEET || []).map(normalize);
    }
    return window.FLEET;
  })();
})();
