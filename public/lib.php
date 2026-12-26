<?php
declare(strict_types=1);

// Vilnius Sacra Web — GPL-3.0-or-later.
const SCOPES = ['city' => 1529146, 'municipality' => 968952];
const MAX_SNAPSHOT_BYTES = 16 * 1024 * 1024;

function validScope(string $scope): bool
{
    return array_key_exists($scope, SCOPES);
}

/** Load only complete, unfiltered snapshots produced by the collector. */
function readSnapshot(string $path, string $scope): array
{
    if (!validScope($scope)) {
        throw new RuntimeException('Invalid scope.');
    }
    $handle = @fopen($path, 'rb');
    if ($handle === false) {
        throw new RuntimeException('Snapshot is not available.');
    }
    try {
        $raw = stream_get_contents($handle, MAX_SNAPSHOT_BYTES + 1);
    } finally {
        fclose($handle);
    }
    if ($raw === false || strlen($raw) > MAX_SNAPSHOT_BYTES) {
        throw new RuntimeException('Snapshot exceeds size limit.');
    }
    $snapshot = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
    if (!is_array($snapshot) ||
        ($snapshot['application'] ?? null) !== 'vilnius_sacra' ||
        ($snapshot['scope']['key'] ?? null) !== $scope ||
        ($snapshot['scope']['osm_relation_id'] ?? null) !== SCOPES[$scope] ||
        !isset($snapshot['sites']) || !is_array($snapshot['sites']) ||
        !array_is_list($snapshot['sites']) ||
        ($snapshot['returned_sites'] ?? null) !== count($snapshot['sites']) ||
        ($snapshot['matched_sites'] ?? null) !== count($snapshot['sites']) ||
        ($snapshot['heuristic_deduplication'] ?? null) !== true ||
        !is_string($snapshot['read_at_utc'] ?? null) ||
        strtotime($snapshot['read_at_utc']) === false) {
        throw new RuntimeException('Invalid or incomplete snapshot.');
    }
    foreach (['religion', 'kind', 'status', 'denomination'] as $filter) {
        if (($snapshot['filters'][$filter] ?? null) !== 'all') {
            throw new RuntimeException('Snapshot must contain all candidates.');
        }
    }
    if (!empty($snapshot['filters']['name']) || !empty($snapshot['filters']['proximity'])) {
        throw new RuntimeException('Snapshot must not use name or proximity filters.');
    }
    foreach ($snapshot['sites'] as $site) {
        if (!is_array($site) || !is_string($site['name'] ?? null) ||
            !is_string($site['kind'] ?? null) || !is_string($site['religion'] ?? null) ||
            !is_string($site['denomination'] ?? null) || !is_string($site['status'] ?? null) ||
            !in_array($site['reference']['type'] ?? null, ['node', 'way', 'relation'], true) ||
            !is_int($site['reference']['id'] ?? null) || $site['reference']['id'] <= 0) {
            throw new RuntimeException('Invalid site record.');
        }
    }
    return $snapshot;
}
