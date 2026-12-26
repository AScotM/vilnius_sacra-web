<?php
declare(strict_types=1);
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Explore mapped sacred architecture in Vilnius using OpenStreetMap data.">
  <title>Vilnius Sacra</title>
  <link rel="stylesheet" href="assets/vendor/bootstrap/bootstrap.min.css">
  <link rel="stylesheet" href="assets/vendor/leaflet/leaflet.css">
  <link rel="stylesheet" href="assets/style.css">
  <script defer src="assets/vendor/leaflet/leaflet.js"></script>
  <script defer src="assets/model.js"></script>
  <script defer src="assets/app.js"></script>
</head>
<body>
<header class="masthead">
  <div class="container-fluid shell d-flex flex-wrap justify-content-between align-items-center gap-3">
    <div class="d-flex align-items-center gap-3">
      <div class="brand-mark" aria-hidden="true">✦</div>
      <div>
        <h1>Vilnius Sacra</h1>
        <p>Sacred architecture of Vilnius</p>
      </div>
    </div>
    <div class="scope-wrap">
      <label for="scope" class="form-label">Geographic scope</label>
      <select id="scope" class="form-select">
        <option value="city">Vilnius city</option>
        <option value="municipality">Vilnius City Municipality</option>
      </select>
    </div>
  </div>
</header>
<main class="container-fluid shell py-4">
  <div class="intro d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
    <div>
      <h2>Explore the sacred city</h2>
      <p class="mb-0">Search mapped places of worship and historic religious architecture.</p>
    </div>
    <div id="source-time" class="source-time" aria-live="polite">Loading snapshot…</div>
  </div>
  <div id="message" class="alert alert-secondary" role="status">Reading local OpenStreetMap snapshot…</div>
  <noscript><p class="alert alert-warning">JavaScript is required to explore the map and inventory.</p></noscript>
  <section class="stats mb-3" aria-label="Filtered inventory statistics">
    <div class="stat"><span>Inventory candidates</span><strong id="count-total">—</strong><small>Matching inventory records</small></div>
    <div class="stat"><span>Churches &amp; cathedrals</span><strong id="count-churches">—</strong><small>Excludes chapels</small></div>
    <div class="stat"><span>Chapels</span><strong id="count-chapels">—</strong><small>Architectural classification</small></div>
    <div class="stat"><span>With coordinates</span><strong id="count-mapped">—</strong><small>Available for the map</small></div>
  </section>
  <section class="filter-panel mb-3" aria-label="Inventory filters">
    <div class="filter-grid">
      <div class="search-cell"><label for="search" class="form-label">Search</label><input id="search" type="search" class="form-control" placeholder="Church name or address"></div>
      <div><label for="religion" class="form-label">Religion</label><select id="religion" class="form-select"><option value="all">All religions</option><option value="christian" selected>Christian</option></select></div>
      <div><label for="denomination" class="form-label">Denomination</label><select id="denomination" class="form-select"><option value="all">All denominations</option></select></div>
      <div><label for="kind" class="form-label">Architecture</label><select id="kind" class="form-select"><option value="all">All types</option></select></div>
      <div><label for="status" class="form-label">OSM status</label><select id="status" class="form-select"><option value="all">All statuses</option></select></div>
      <button id="reset" type="button" class="btn btn-outline-secondary align-self-end">Reset</button>
    </div>
  </section>
  <div class="explorer">
    <section class="map-panel" aria-label="Interactive map">
      <div class="panel-heading d-flex justify-content-between align-items-center gap-2">
        <div><h2>Map</h2><p id="map-count" class="mb-0">Awaiting snapshot</p></div>
        <button id="fit" type="button" class="btn btn-sm btn-outline-secondary" disabled>Fit results</button>
      </div>
      <div id="map" aria-label="Map of Vilnius sacred architecture"></div>
      <div id="map-notice" class="map-notice" hidden></div>
      <div class="map-legend"><span><i class="legend-dot church"></i> Church / cathedral</span><span><i class="legend-dot chapel"></i> Chapel</span><span><i class="legend-dot other"></i> Other site</span></div>
      <div id="details" class="detail-panel" aria-live="polite"><p class="mb-0 text-secondary">Select a place on the map or in the inventory to see its OSM details.</p></div>
    </section>
    <section class="inventory" aria-label="Matching places">
      <div class="panel-heading">
        <h2>Inventory</h2>
        <p id="result-count" class="mb-0" aria-live="polite">Awaiting snapshot</p>
      </div>
      <div id="results" class="results"></div>
      <div class="pagination-bar d-flex align-items-center justify-content-between gap-2">
        <button type="button" id="prev" class="btn btn-sm btn-outline-secondary" disabled>Previous</button>
        <span id="page-label" aria-live="polite">—</span>
        <button type="button" id="next" class="btn btn-sm btn-outline-secondary" disabled>Next</button>
      </div>
    </section>
  </div>
  <footer>
    <p>Data and map: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> (ODbL). Inventory collected through Overpass using Vilnius Sacra.</p>
    <p>These are OSM-derived candidates, not an official register of active congregations. Religion may be inferred; coordinates can be building centres rather than entrances. Current access and worship times are not verified.</p>
    <p class="mb-0">Vilnius Sacra Web 1.0.0 · GPLv3</p>
  </footer>
</main>
</body>
</html>
