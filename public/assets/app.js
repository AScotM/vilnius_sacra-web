/* Vilnius Sacra Web — GPL-3.0-or-later. */
'use strict';

const M = window.Sacra;
const $ = id => document.getElementById(id);
const pageSize = 25;
const fields = ['religion', 'denomination', 'kind', 'status'];
let snapshot = null;
let sites = [];
let matched = [];
let page = 0;
let selectedId = null;
let activeRequest = null;
let map = null;
let markers = null;
let markerIndex = new Map();

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function externalLink(title, url) {
    const link = element('a', title, 'btn btn-sm btn-outline-secondary');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
}

function message(text, type = 'secondary') {
    $('message').textContent = text;
    $('message').className = 'alert alert-' + type;
    $('message').hidden = !text;
}

function localTime(value) {
    const time = new Date(value);
    return Number.isNaN(time.getTime()) ? 'Unknown' :
        time.toLocaleString('en-GB', { timeZone: 'Europe/Vilnius', dateStyle: 'medium', timeStyle: 'short' });
}

function setOptions(field, values, preferred = 'all') {
    const select = $(field);
    const allLabels = {
        religion: 'All religions', denomination: 'All denominations',
        kind: 'All types', status: 'All statuses'
    };
    select.replaceChildren(new Option(allLabels[field], 'all'));
    for (const value of values) select.add(new Option(M.label(value), value));
    select.value = values.includes(preferred) ? preferred : 'all';
}

function populateFilters(reset = true) {
    for (const field of fields) {
        const preferred = reset ? (field === 'religion' ? 'christian' : 'all') : $(field).value;
        const values = M.options(sites, field);
        if (field === 'religion' && !values.includes('christian')) values.unshift('christian');
        setOptions(field, values, preferred);
    }
    if (reset) $('search').value = '';
    updateDenominations();
}

function updateDenominations() {
    const religion = $('religion').value;
    const pool = religion === 'all' ? sites : sites.filter(s => s.religion === religion);
    setOptions('denomination', M.options(pool, 'denomination'), $('denomination').value);
}

function initializeMap() {
    if (map || !window.L) {
        if (!window.L) {
            $('map-notice').hidden = false;
            $('map-notice').textContent = 'Map library unavailable. The inventory and detail links remain usable.';
        }
        return;
    }
    map = L.map('map', { scrollWheelZoom: false, preferCanvas: false }).setView([54.6872, 25.2797], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).on('tileerror', () => {
        $('map-notice').hidden = false;
        $('map-notice').textContent = 'Some base-map tiles could not load. The local inventory is still available.';
    }).addTo(map);
    markers = L.layerGroup().addTo(map);
}

function fitMap() {
    if (!map || !markerIndex.size) return;
    const bounds = L.latLngBounds([...markerIndex.values()].map(marker => marker.getLatLng()));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15, animate: false });
}

function renderMarkers() {
    markerIndex.clear();
    if (markers) markers.clearLayers();
    if (!map) {
        $('fit').disabled = true;
        return;
    }
    for (const site of matched) {
        if (!M.validPosition(site)) continue;
        const key = M.id(site);
        const marker = L.circleMarker([site.position.latitude, site.position.longitude], {
            radius: 7, color: '#ffffff', weight: 1.5, fillColor: M.markerColor(site), fillOpacity: 0.94
        });
        // Use DOM nodes, never HTML from external names or tags.
        const popup = element('div');
        popup.append(element('strong', site.name), element('p', M.label(site.kind), 'mb-0'));
        marker.bindPopup(popup);
        marker.on('click', () => selectSite(site, false));
        marker.addTo(markers);
        markerIndex.set(key, marker);
    }
    $('fit').disabled = markerIndex.size === 0;
}

function clearDetails() {
    selectedId = null;
    $('details').replaceChildren(element('p',
        'Select a place on the map or in the inventory to see its OSM details.', 'mb-0 text-secondary'));
}

function selectSite(site, pan = true) {
    selectedId = M.id(site);
    const details = $('details');
    const title = element('h3', site.name);
    const list = element('dl');
    function row(name, value) {
        if (value === undefined || value === null || value === '') return;
        list.append(element('dt', name), element('dd', String(value)));
    }
    if (site.name_lt && site.name_lt !== site.name) row('Lithuanian name', site.name_lt);
    if (site.name_en && site.name_en !== site.name) row('English name', site.name_en);
    row('Architecture', M.label(site.kind));
    row('Kind evidence', site.kind_evidence);
    row('Religion', M.label(site.religion));
    row('Religion evidence', site.religion_evidence);
    row('Denomination', M.label(site.denomination));
    row('OSM status', M.label(site.status));
    row('Address', site.address);
    row('Historic tag', site.historic);
    row('Heritage tag', site.heritage);
    row('Start date tag', site.start_date);
    row('Position', M.validPosition(site) ?
        site.position.latitude.toFixed(5) + ', ' + site.position.longitude.toFixed(5) : 'Not available');
    if (M.validPosition(site)) row('Position method', M.label(site.position.method));
    if (Array.isArray(site.references)) row('OSM references', site.references.length);
    const links = element('div', undefined, 'detail-links');
    const osm = M.osmURL(site);
    const google = M.mapsURL(site);
    const website = M.safeWebsite(site.website);
    if (osm) links.append(externalLink('OpenStreetMap record', osm));
    if (google) links.append(externalLink('Open in Google Maps', google));
    if (website) links.append(externalLink('Tagged website', website));
    details.replaceChildren(title, list, links);

    const marker = markerIndex.get(selectedId);
    if (marker && pan) {
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15), { animate: false });
        marker.openPopup();
    }
    const index = matched.findIndex(s => M.id(s) === selectedId);
    if (index >= 0) page = Math.floor(index / pageSize);
    renderList();
    const active = $('results').querySelector('.selected');
    if (active) {
        // Scroll only the inventory and keep the page/map position unchanged.
        const listBox = $('results').getBoundingClientRect();
        const activeBox = active.getBoundingClientRect();
        if (activeBox.top < listBox.top || activeBox.bottom > listBox.bottom) {
            $('results').scrollTop += activeBox.top - listBox.top;
        }
    }
}

function renderList() {
    const results = $('results');
    const pages = Math.ceil(matched.length / pageSize);
    page = Math.max(0, Math.min(page, Math.max(0, pages - 1)));
    results.replaceChildren();
    if (!matched.length) {
        results.append(element('p', snapshot ? 'No candidates match these filters.' : 'No snapshot loaded.', 'p-3 text-secondary'));
    }
    for (const site of matched.slice(page * pageSize, (page + 1) * pageSize)) {
        const button = element('button', undefined, 'result-item');
        button.type = 'button';
        const chosen = M.id(site) === selectedId;
        button.classList.toggle('selected', chosen);
        button.setAttribute('aria-pressed', String(chosen));
        button.append(element('span', site.name, 'result-name'));
        button.append(element('span', [M.label(site.kind), M.label(site.denomination), M.label(site.status)].join(' · '), 'result-meta'));
        if (site.address) button.append(element('span', site.address, 'result-address'));
        if (!M.validPosition(site)) button.append(element('span', 'No coordinates', 'result-address'));
        button.addEventListener('click', () => {
            selectSite(site);
            // Preserve keyboard focus after replacing the result list.
            $('results').querySelector('.selected')?.focus({ preventScroll: true });
        });
        results.append(button);
    }
    $('page-label').textContent = pages ? (page + 1) + ' / ' + pages : '—';
    $('prev').disabled = page === 0;
    $('next').disabled = page + 1 >= pages;
    $('result-count').textContent = snapshot ? matched.length.toLocaleString('en-GB') + ' matching candidates' : 'No snapshot loaded';
}

function applyFilters(fit = false) {
    const filters = { search: $('search').value };
    for (const field of fields) filters[field] = $(field).value;
    matched = M.filterSites(sites, filters);
    const counts = M.summarize(matched);
    for (const key of Object.keys(counts)) {
        $('count-' + key).textContent = snapshot ? counts[key].toLocaleString('en-GB') : '—';
    }
    $('map-count').textContent = snapshot ? counts.mapped + ' of ' + counts.total + ' matching candidates have coordinates' : 'Awaiting snapshot';
    page = 0;
    clearDetails();
    renderMarkers();
    renderList();
    $('results').scrollTop = 0;
    if (fit) fitMap();
}

async function loadScope() {
    activeRequest?.abort();
    const controller = new AbortController();
    activeRequest = controller;
    const scope = $('scope').value;
    snapshot = null;
    sites = [];
    populateFilters();
    applyFilters();
    $('source-time').textContent = 'Loading snapshot…';
    message('Reading local OpenStreetMap snapshot…');
    try {
        const response = await fetch('api.php?scope=' + encodeURIComponent(scope), {
            signal: controller.signal, headers: { Accept: 'application/json' }
        });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.sites)) throw new Error('No snapshot');
        if (controller.signal.aborted) return;
        snapshot = data;
        sites = data.sites;
        const base = data.source?.metadata?.timestamp_osm_base;
        const read = data.read_at_utc;
        $('source-time').textContent = 'OSM data: ' + localTime(base || read) + ' (Vilnius time)';
        const age = Date.now() - new Date(base || read).getTime();
        if (age > 48 * 60 * 60 * 1000) {
            message('This snapshot is more than 48 hours old. Showing the last available inventory.', 'warning');
        } else message('');
        initializeMap();
        populateFilters();
        applyFilters(true);
    } catch (error) {
        if (controller.signal.aborted) return;
        $('source-time').textContent = 'No valid snapshot';
        message('No valid snapshot for this scope. Generate one using the refresh script described in the README.', 'warning');
    }
}

$('scope').addEventListener('change', loadScope);
for (const field of fields) {
    $(field).addEventListener('change', () => {
        if (field === 'religion') updateDenominations();
        applyFilters();
    });
}
let searchTimeout;
$('search').addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => applyFilters(), 150);
});
$('reset').addEventListener('click', () => { populateFilters(); applyFilters(true); });
$('fit').addEventListener('click', fitMap);
$('prev').addEventListener('click', () => { page--; renderList(); $('results').scrollTop = 0; });
$('next').addEventListener('click', () => { page++; renderList(); $('results').scrollTop = 0; });
loadScope();
