#!/usr/bin/env bash
# Refresh one scope, never from an HTTP request. Preserve the last good snapshot.
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
scope="${1:-city}"
data_dir="${2:-$root/public/data}"
case "$scope" in
    city|municipality) ;;
    *) printf 'Usage: %s [city|municipality] [data-directory]\n' "$0" >&2; exit 2 ;;
esac
collector="$root/bin/vilnius_sacra"
if [[ ! -x "$collector" ]]; then
    echo "Build the collector first: make build" >&2
    exit 1
fi
command -v php >/dev/null || { echo "PHP CLI is required." >&2; exit 1; }
mkdir -p -- "$data_dir"
exec 9>"$data_dir/.$scope.lock"
flock -n 9 || { echo "Refresh already running for $scope." >&2; exit 1; }
target="$data_dir/$scope.json"
# Avoid unnecessary load on public Overpass instances.
if [[ -f "$target" ]] && [[ -n "$(find "$target" -mmin -360 -print -quit)" ]] &&
   php "$root/scripts/validate.php" "$target" "$scope" >/dev/null 2>&1; then
    echo "Snapshot is less than six hours old; leaving it unchanged."
    exit 0
fi
temporary="$(mktemp "$data_dir/.$scope.tmp.XXXXXXXX")"
trap 'rm -f -- "$temporary"' EXIT
"$collector" -scope "$scope" -religion all -format json >"$temporary"
php "$root/scripts/validate.php" "$temporary" "$scope"
chmod 0644 "$temporary"
mv -f -- "$temporary" "$target"
echo "Published $target"
