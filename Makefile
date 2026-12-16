.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara169 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara169 demo

grafico:
	./bin/ara169 grafico > assets/grafico.svg

serve:
	./bin/ara169 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara169 grafico > /tmp/ara169-grafico-check.svg
	diff assets/grafico.svg /tmp/ara169-grafico-check.svg
	./bin/ara169 demo > /dev/null
	./bin/ara169 analisar exemplo/equipe.json > /dev/null

clean:
	rm -rf node_modules dist
