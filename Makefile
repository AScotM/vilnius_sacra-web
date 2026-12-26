.PHONY: build refresh refresh-municipality serve test clean
build:
	mkdir -p bin
	cd collector && go build -trimpath -o ../bin/vilnius_sacra .
refresh: build
	./scripts/refresh.sh city
refresh-municipality: build
	./scripts/refresh.sh municipality
serve:
	php -S 127.0.0.1:8080 -t public
test:
	cd collector && go test ./...
	php tests/test_snapshot.php
	node --test tests/model.test.js
	bash -n scripts/refresh.sh
clean:
	rm -rf bin
