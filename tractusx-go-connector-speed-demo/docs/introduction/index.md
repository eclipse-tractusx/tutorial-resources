# 1 · Introduction

Before you start anything, four short pages on **why** this demo exists.

1. [Two companies, one parts list](two-companies.md): the problem a connector solves, and
   why its speed matters.
2. [A dataspace in two minutes](dataspace.md): who is in a Tractus-X dataspace and what
   happens when data changes hands.
3. [Why a Go connector](why-go.md): what the Tractus-X Go connector does differently.
4. [Who needs this?](who-needs-this.md): who has the problem, and where to see the demo
   online without installing anything.

## The key differences, in one minute

| | Tractus-X EDC | Tractus-X Go connector |
|---|---|---|
| ⚡ **Speed** | each step waits for the next round of a loop | each step starts at once |
| 📦 **Size** | two Java processes | one small Go program |
| 🔌 **For applications** | about ten calls for one exchange | two calls |
| 🏢 **Scale** | one company per deployment | many companies and dataspaces |
| 🤝 **Standards** | DSP and DCP | the same DSP and DCP: they talk to each other |

---

[← Home](../index.md) · [Next: Two companies, one parts list →](two-companies.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
