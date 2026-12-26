<?php
declare(strict_types=1);
require __DIR__ . '/../public/lib.php';

// Synthetic record: validation only.
$site = [
    'reference' => ['type' => 'node', 'id' => 1], 'name' => 'Test candidate',
    'kind' => 'church', 'religion' => 'christian', 'denomination' => 'unknown',
    'status' => 'building-only',
];
$snapshot = [
    'application' => 'vilnius_sacra', 'scope' => ['key' => 'city', 'osm_relation_id' => 1529146],
    'read_at_utc' => '2026-12-26T00:00:00Z', 'heuristic_deduplication' => true,
    'filters' => array_fill_keys(['religion', 'kind', 'status', 'denomination'], 'all'),
    'matched_sites' => 1, 'returned_sites' => 1, 'sites' => [$site],
];
$path = tempnam(sys_get_temp_dir(), 'sacra-test-');
if ($path === false) throw new RuntimeException('Cannot create temporary file.');
try {
    file_put_contents($path, json_encode($snapshot, JSON_THROW_ON_ERROR));
    if (readSnapshot($path, 'city') !== $snapshot) throw new RuntimeException('Valid snapshot changed.');
    $badCases = [
        array_replace($snapshot, ['returned_sites' => 0]),
        array_replace($snapshot, ['filters' => ['religion' => 'christian']]),
        array_replace($snapshot, ['scope' => ['key' => 'city', 'osm_relation_id' => 5]]),
        array_replace($snapshot, ['sites' => [['name' => 'Invalid']]]),
    ];
    foreach ($badCases as $invalid) {
        file_put_contents($path, json_encode($invalid, JSON_THROW_ON_ERROR));
        try {
            readSnapshot($path, 'city');
        } catch (RuntimeException) {
            continue;
        }
        throw new RuntimeException('Invalid snapshot accepted.');
    }
    echo "Snapshot tests passed.\n";
} finally {
    unlink($path);
}
