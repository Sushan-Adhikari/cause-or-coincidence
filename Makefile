serve:            # the page on http://localhost:8033
	python3 -m http.server 8033 --directory web
test:             # needs Node 20 or newer
	node --test tests/*.test.mjs
.PHONY: serve test
