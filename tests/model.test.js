// Synthetic records only. Never shipped as a live snapshot.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../public/assets/model.js');

const site = (id, fields = {}) => ({
    reference: { type: 'node', id }, name: 'Test ' + id, religion: 'christian',
    denomination: 'roman_catholic', kind: 'church', status: 'worship-tagged',
    position: { latitude: 54.68, longitude: 25.28, method: 'node' }, ...fields
});
const sites = [
    site(1, { name: 'Šv. Testas', address: 'Žalioji g.' }),
    site(2, { kind: 'chapel', denomination: 'unknown', position: null }),
    site(3, { religion: 'jewish', kind: 'synagogue', denomination: 'unknown' }),
    site(4, { kind: 'cathedral', status: 'former-tagged', name_en: 'Example Cathedral' })
];
test('Lithuanian accent-insensitive search includes address and alternate names', () => {
    assert.equal(M.filterSites(sites, { search: 'sv zalioji' })[0].reference.id, 1);
    assert.equal(M.filterSites(sites, { search: 'example cathedral' })[0].reference.id, 4);
});
test('filters compose without changing the source inventory', () => {
    assert.deepEqual(M.filterSites(sites, { religion: 'christian', denomination: 'unknown' }).map(M.id), ['node/2']);
    assert.equal(M.filterSites(sites, { status: 'former-tagged', kind: 'cathedral' }).length, 1);
    assert.equal(sites.length, 4);
});
test('counts distinguish chapels, churches and sites without coordinates', () => {
    assert.deepEqual(M.summarize(sites), { total: 4, churches: 2, chapels: 1, mapped: 3 });
    assert.equal(M.validPosition(site(10, { position: { latitude: 99, longitude: 20 } })), false);
    assert.equal(M.validPosition(site(11, { position: { latitude: '54', longitude: 25 } })), false);
});
test('safe links and keyless external maps', () => {
    assert.equal(M.osmURL(sites[0]), 'https://www.openstreetmap.org/node/1');
    assert.equal(M.osmURL({ reference: { type: 'other', id: 1 } }), null);
    assert.equal(M.mapsURL(sites[1]), null);
    assert.equal(M.mapsURL(sites[0]), 'https://www.google.com/maps/search/?api=1&query=54.68%2C25.28');
    assert.equal(M.safeWebsite('javascript:alert(1)'), null);
    assert.equal(M.safeWebsite('https://user:pass@example.org'), null);
    assert.equal(M.safeWebsite('https://example.org'), 'https://example.org/');
});
test('options contain unique actual labels', () => {
    assert.deepEqual(M.options(sites, 'denomination'), ['roman_catholic', 'unknown']);
});
