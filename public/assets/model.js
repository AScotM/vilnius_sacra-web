/* Vilnius Sacra Web — GPL-3.0-or-later. Pure inventory operations. */
(function (root, factory) {
    const model = factory();
    if (typeof module === 'object' && module.exports) module.exports = model;
    else root.Sacra = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    function normalize(value) {
        return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
    }

    function label(value) {
        const words = String(value || 'unknown').replace(/[_-]/g, ' ');
        return words.charAt(0).toUpperCase() + words.slice(1);
    }

    function validPosition(site) {
        const p = site.position;
        return !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) &&
            Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
    }

    function id(site) {
        return site.reference.type + '/' + site.reference.id;
    }

    function filterSites(sites, filters) {
        const terms = normalize(filters.search).split(/\s+/).filter(Boolean);
        return sites.filter(site => {
            for (const key of ['religion', 'denomination', 'kind', 'status']) {
                if (filters[key] && filters[key] !== 'all' && filters[key] !== site[key]) return false;
            }
            const haystack = normalize([site.name, site.name_lt, site.name_en, site.address].join(' '));
            return terms.every(term => haystack.includes(term));
        }).sort((a, b) => String(a.name).localeCompare(String(b.name), 'lt', { sensitivity: 'base' }) ||
            id(a).localeCompare(id(b)));
    }

    function summarize(sites) {
        return {
            total: sites.length,
            churches: sites.filter(s => s.kind === 'church' || s.kind === 'cathedral').length,
            chapels: sites.filter(s => s.kind === 'chapel').length,
            mapped: sites.filter(validPosition).length
        };
    }

    function options(sites, field) {
        return [...new Set(sites.map(s => s[field]).filter(Boolean))]
            .sort((a, b) => label(a).localeCompare(label(b)));
    }

    function osmURL(site) {
        const ref = site.reference;
        if (!ref || !['node', 'way', 'relation'].includes(ref.type) ||
            !Number.isSafeInteger(ref.id) || ref.id <= 0) return null;
        return 'https://www.openstreetmap.org/' + ref.type + '/' + ref.id;
    }

    function mapsURL(site) {
        if (!validPosition(site)) return null;
        return 'https://www.google.com/maps/search/?api=1&query=' +
            encodeURIComponent(site.position.latitude + ',' + site.position.longitude);
    }

    function safeWebsite(value) {
        try {
            const url = new URL(value);
            return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
        } catch { return null; }
    }

    function markerColor(site) {
        if (site.kind === 'church' || site.kind === 'cathedral') return '#8c4a48';
        if (site.kind === 'chapel') return '#a77a31';
        return '#487879';
    }

    return { normalize, label, validPosition, id, filterSites, summarize, options, osmURL, mapsURL, safeWebsite, markerColor };
});
