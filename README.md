# Vilnius Sacra — Web Edition

A lightweight, self-hosted web observatory for sacred architecture in Vilnius.
It presents real OpenStreetMap candidates using the original Vilnius Sacra Go
collector, PHP 8.1+, Bootstrap and Leaflet. The browser searches and filters
a local snapshot rather than querying Overpass repeatedly.

## Features

- City or City Municipality boundary, using the existing collector's OSM relations.
- Christian architecture by default, with an all-religions inventory.
- Search names, Lithuanian and English alternate names, and mapped addresses.
- Filter by religion, denomination, architectural type and OSM status.
- Counts of matching candidates, churches/cathedrals, chapels and mapped records.
- Interactive OpenStreetMap base map and linked, paginated inventory.
- Site details, classification evidence, coordinates and OSM record links.
- Optional external Google Maps links for individual coordinates.
- Local Bootstrap 5 and Leaflet assets; no CDN, database, Composer, npm runtime,
  Google Maps embedding, Google API key or billing account.
- Manual or scheduled atomic snapshot refresh. PHP only reads local files.

## Quick start on Fedora

Requirements: Go 1.27 (the original collector's declared version), PHP 8.1+
with CLI and JSON support, Bash, GNU coreutils, make and util-linux flock.

```bash
sudo dnf install golang php-cli make unzip util-linux
unzip vilnius-sacra-web-1.0.0.zip
cd vilnius-sacra-web-1.0.0

make build
./scripts/refresh.sh city

# Optional second geographic scope
./scripts/refresh.sh municipality

make serve
```

Open <http://127.0.0.1:8080/>. The development server is bound to loopback
only. No snapshot is bundled: generate a fresh one using the refresh command
before exploring the inventory. If a scope has not been refreshed, the web
page displays an explicit unavailable state rather than invented counts.

The collector makes an outbound Overpass request when a refresh is needed;
the browser retrieves map tiles from OpenStreetMap when displaying the map.
An internet connection is necessary for these operations. The inventory
remains usable if the tile service fails.

## Apache + PHP-FPM deployment

Install the web serving packages if not already present:

```bash
sudo dnf install httpd php-fpm
sudo systemctl enable --now php-fpm httpd
```

After generating snapshots as a regular user, deploy only the **public/**
directory, not the collector, scripts or tests.

```bash
sudo install -d -m 0755 /var/www/html/vilnius-sacra
sudo cp -r public/. /var/www/html/vilnius-sacra/
sudo restorecon -RFv /var/www/html/vilnius-sacra
```

Open `http://SERVER_ADDRESS/vilnius-sacra/`. Ensure the distribution's Apache
PHP-FPM integration is enabled and serving PHP normally. On a remote or public
server, use your normal HTTPS configuration and firewall policy.

With Fedora's normal Apache document root and SELinux labeling, the PHP
application only needs read access. It does not need writable web directories
or the `httpd_can_network_connect` SELinux boolean. Keep SELinux enforcing.

### Refreshing published snapshots

Run refreshes in the project directory as a regular user. Then publish the
validated snapshot atomically on the same filesystem as the live data
directory. Example for the city:

```bash
./scripts/refresh.sh city
sudo install -m 0644 public/data/city.json /var/www/html/vilnius-sacra/data/.city.new
sudo restorecon -v /var/www/html/vilnius-sacra/data/.city.new
sudo mv -f /var/www/html/vilnius-sacra/data/.city.new /var/www/html/vilnius-sacra/data/city.json
sudo restorecon -v /var/www/html/vilnius-sacra/data/city.json
```

Repeat with `municipality` if needed. Avoid running overlapping deployment
commands; the refresh script itself uses a per-scope lock. A data directory may
also be passed as the script's second argument if the refresh account already
has the appropriate permissions. Never make the deployed directory writable by
the PHP worker just to enable refreshes.

For unattended refresh, schedule the script and atomic publication using a
systemd timer or cron under an appropriate account. Daily refresh is generally
sufficient for this kind of inventory. The script skips a valid snapshot
younger than six hours, fails safely if collection or validation fails, and
preserves the previous valid snapshot. It does not retry in a tight loop.
The browser reports when the underlying OSM data is over 48 hours old.

## Project structure

```text
collector/               Original Vilnius Sacra 1.0.0 Go source and tests
public/
  index.php              Bootstrap interface
  api.php                Read-only, scope-restricted snapshot API
  lib.php                Snapshot validation
  data/                  Generated local snapshots (ignored by Git)
  assets/
    style.css             Responsive theme
    model.js              Pure filtering, counts and link helpers
    app.js                Leaflet, inventory and interaction
    vendor/               Local Bootstrap and Leaflet distributions
scripts/
  refresh.sh             Locked, validated atomic refresh
  validate.php           CLI validation
tests/                   JavaScript and PHP unit tests
Makefile
LICENSE
```

The collector is included unchanged; its documentation and test fixtures
remain in `collector/`. It verifies the OSM boundary and query completeness,
classifies architecture and religion from available tags, and conservatively
merges likely duplicate representations. The web edition consumes its
unfiltered all-religions JSON snapshot. Its API accepts only the two fixed
scope keys; file paths cannot be supplied by HTTP clients.

## Testing

```bash
sudo dnf install nodejs
make test
```

Individually: `cd collector && go test ./...`, `php tests/test_snapshot.php`,
`node --test tests/model.test.js`, and `bash -n scripts/refresh.sh`.
Test records are synthetic, are not live geographical data, and are not
published in the web data directory.

## Data limitations and usage policies

OpenStreetMap is community-maintained. Candidates may represent religious
buildings, tagged places of worship or former sites. The results are not an
official census of active churches or congregations. Religion may be inferred
from architecture, denomination may be unknown, tags may conflict, and some
sites lack coordinates. Building locations may represent bounding box centres,
not entrances. Confirm current access, status and service hours independently.
City and municipality are separate OSM boundary scopes, not additive totals.

The browser uses the public OSM standard tile service with its required
attribution. It does not prefetch or bulk-download tiles. Observe the
[OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
and [Overpass public instance guidance](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html).
For sizeable public traffic, use a suitable tile service or your own
infrastructure rather than assuming unlimited availability of the public
services. No service-level guarantee is implied.

Google Maps links are optional ordinary external links using the documented
[Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
format; no Google Maps SDK or API is loaded. Visiting such a link opens the
third-party service, subject to its own terms.

## Licensing

Application source: GNU GPL v3 (see LICENSE and original collector license).
OpenStreetMap data: Open Database License (ODbL), © OpenStreetMap contributors.
See <https://www.openstreetmap.org/copyright> for attribution and data terms.
If distributing collected data or derived databases, observe applicable ODbL
obligations separately from the software license.

Bootstrap and Leaflet are bundled under their respective licenses in
`public/assets/vendor/`.
