<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-cache');

$scope = $_GET['scope'] ?? 'city';
if (!is_string($scope) || !validScope($scope)) {
    http_response_code(400);
    echo json_encode(['error' => 'Choose city or municipality.']);
    exit;
}
try {
    $snapshot = readSnapshot(__DIR__ . '/data/' . $scope . '.json', $scope);
    echo json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    http_response_code(503);
    echo json_encode(['error' => 'No valid snapshot is available for this scope. Run the refresh script on the server.']);
}
