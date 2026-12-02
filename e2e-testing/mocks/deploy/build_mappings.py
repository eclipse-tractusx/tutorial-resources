#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
# SPDX-License-Identifier: Apache-2.0
"""Collect every product's WireMock mappings into one folder for the cluster.

Each mapping already carries its product in the path (/mock/<product>/...), so one
WireMock serves them all. Writes mappings/<product>__<file>.json and the list of
files into kustomization.yaml, between the two marker lines.
"""
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "mappings"
START, END = "      # mappings: start", "      # mappings: end"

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
