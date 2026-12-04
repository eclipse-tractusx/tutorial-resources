#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
# SPDX-License-Identifier: Apache-2.0
"""Collect every product's WireMock mappings into one folder for the cluster.

Each mapping already carries its product in the path (/mock/<product>/...), so one
WireMock serves them all. Writes mappings/<product>__<file>.json and the list of
files into kustomization.yaml, between the two marker lines.
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "mappings"
START, END = "      # mappings: start", "      # mappings: end"
RESET = pathlib.Path("bruno", "0 Mock control", "01 Reset every scenario.bru")
OWN = re.compile(r"const own = (\[.*?\]);")


def check_scenarios() -> None:
    """One WireMock serves every team, so a scenario belongs to one product only,
    and each product's reset request names exactly its own scenarios."""
    owners: dict[str, set[str]] = {}
    per_product: dict[str, set[str]] = {}
    for source in HERE.parent.glob("*/wiremock/mappings/*.json"):
        product = source.parents[2].name
        data = json.loads(source.read_text())
        for mapping in data.get("mappings", [data]):
            if name := mapping.get("scenarioName"):
                owners.setdefault(name, set()).add(product)
                per_product.setdefault(product, set()).add(name)
    problems = [f"scenario {name!r} is used by {sorted(p)}: give each product its own name"
                for name, p in sorted(owners.items()) if len(p) > 1]
    for product_dir in sorted(p for p in HERE.parent.iterdir() if (p / "wiremock").is_dir()):
        expected = per_product.get(product_dir.name, set())
        reset = product_dir / RESET
        if not reset.exists():
            if expected:
                problems.append(f"{product_dir.name}: no '{RESET}' for its scenarios {sorted(expected)}")
            continue
        found = OWN.search(reset.read_text())
        named = set(json.loads(found.group(1))) if found else None
        if named != expected:
            problems.append(f"{product_dir.name}: '{RESET}' resets {sorted(named or [])}, "
                            f"its mappings use {sorted(expected)}")
    if problems:
        sys.exit("\n".join(problems))


check_scenarios()

OUT.mkdir(exist_ok=True)
for old in OUT.glob("*.json"):
    old.unlink()
names = []
for source in sorted(HERE.parent.glob("*/wiremock/mappings/*.json")):
    product = source.parents[2].name
    name = f"{product}__{source.name}"
    (OUT / name).write_text(source.read_text())
    names.append(name)

kustomization = HERE / "kustomization.yaml"
text = kustomization.read_text()
head, rest = text.split(START + "\n", 1)
_, tail = rest.split(END, 1)
files = "".join(f"      - mappings/{name}\n" for name in names)
kustomization.write_text(head + START + "\n" + files + END + tail)
print(f"{len(names)} mappings from {len({n.split('__')[0] for n in names})} products")
