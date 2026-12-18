#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
# SPDX-License-Identifier: Apache-2.0
#
# Runs every test folder of every mock's Bruno collection (`<n> <test-id>`, one per test of the
# product's spec) against one WireMock with the cluster set in mocks/deploy/mappings, as in the
# workshop. Each folder runs twice, with the `mock` environment and with the `workshop` one pointed
# at this WireMock, each time from fresh scenarios. Requests tagged `connector` call a real
# connector or registry and are skipped.
#
# Usage: mocks/deploy/check_bruno.sh [product ...]
# Needs Docker and the Bruno CLI (`npm install -g @usebruno/cli`). PORT defaults to 8089, the
# port of the collections' `mock` environment.
set -euo pipefail

mocks=$(cd "$(dirname "$0")/.." && pwd)
port=${PORT:-8089}
container=e2e-mocks-bruno-check

docker rm -f "$container" >/dev/null 2>&1 || true
docker run -d --name "$container" -p "$port:8080" -v "$mocks/deploy:/home/wiremock" \
  wiremock/wiremock:3.13.2 --global-response-templating >/dev/null
trap 'docker rm -f "$container" >/dev/null 2>&1 || true' EXIT
for _ in $(seq 60); do
  curl -sf "localhost:$port/__admin/health" >/dev/null && break
  sleep 1
done

if [ $# -eq 0 ]; then
  set -- $(cd "$mocks" && for d in */bruno; do [ -d "${d%/bruno}/wiremock" ] && echo "${d%/bruno}"; done)
fi

failed=0
for product in "$@"; do
  collection="$mocks/$product/bruno"
  env=$(mktemp)
  sed "s/localhost:8089/localhost:$port/g" "$collection/environments/mock.bru" > "$env"
  while IFS= read -r folder; do
    for environment in mock workshop; do
      if [ "$environment" = mock ]; then
        args=(--env-file "$env")
      else
        args=(--env workshop --env-var "mocksHost=http://localhost:$port")
      fi
      curl -sf -X POST "localhost:$port/__admin/scenarios/reset" >/dev/null
      if out=$(cd "$collection" && bru run "$folder" -r "${args[@]}" --exclude-tags connector 2>&1) \
          && grep -q "PASS" <<<"$out"; then
        echo "ok   $product / $folder ($environment)"
      else
        echo "FAIL $product / $folder ($environment)"
        grep -E "✕|Error|expected" <<<"$out" | head -20 || true
        failed=1
      fi
    done
  done < <(cd "$collection" && ls -d -- */ | sed 's#/$##' | grep -E '^[1-9][0-9]* ' | sort -n)
  rm -f "$env"
done
exit "$failed"
