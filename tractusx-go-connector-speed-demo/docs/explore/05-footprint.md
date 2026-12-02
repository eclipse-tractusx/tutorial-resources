# Start-up and footprint

Speed is one cost. The other is what a connector needs just to run, every hour, at every
company.

## Cold start

Open the **Start-up** tab and press **Cold start**. The dashboard stops all four connectors,
starts them together, and times each one until it serves requests.

![Cold start](../assets/screenshots/08-start-up.png)

The Go connectors are ready in a fraction of a second, Tractus-X EDC in a few seconds. A
fast start matters when a connector scales up under load, or restarts after an update.

## CPU and memory

Open the **CPU and memory** tab. It shows what Docker reports for each connector, every
second, and the CPU each one used during the last race.

![CPU and memory](../assets/screenshots/07-cpu-and-memory.png)

Below that, the page estimates what this footprint costs in a year at cloud prices, for a
number of connectors you choose. Change the number to the companies in your network and
see what it adds up to.

---

[← One exchange, step by step](04-step-by-step.md) · [Home](../index.md) · [Next: 4 · Conclusion →](../conclusion.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
