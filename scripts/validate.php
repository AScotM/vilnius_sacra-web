<?php
declare(strict_types=1);
require __DIR__ . '/../public/lib.php';

if ($argc !== 3) {
    fwrite(STDERR, "Usage: php scripts/validate.php FILE SCOPE\n");
    exit(2);
}
try {
    $snapshot = readSnapshot($argv[1], $argv[2]);
    printf("Validated %s: %d candidates\n", $argv[2], count($snapshot['sites']));
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
