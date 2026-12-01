#!/bin/sh
# DEC-286: os testes do PC e do GitHub são este script só (ci.yml e .githooks/pre-push chamam aqui).
set -e
cd "$(dirname "$0")/.."
export TZ=UTC

echo "== Links, índices e ids"
python3 tools/conferir.py

echo "== Lint (eslint e html-validate)"
npm run lint

echo "== Testes com cobertura (piso 80%)"
npx jest --ci --coverage
