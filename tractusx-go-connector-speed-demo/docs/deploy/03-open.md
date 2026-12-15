# Open the dashboard

> [!WARNING]
> **These steps do not work at the moment.** The Tractus-X Go connector is not published
> yet. A pre-release image was provided for the Tractus-X Community Days only, and the
> Compose file no longer names it, so `docker compose up` stops with an error. The steps
> work again once the connector has a published image. Until then, go on to
> [3 · Explore](../explore/index.md) with the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).

Open **<http://localhost:8800>** in your browser.

![The top of the dashboard](../assets/screenshots/01-dashboard.png)

Look at the chip in the top right corner. It counts the connectors that are ready. Wait
until it says **Live · 4 of 4 ready**. Then the buttons work.

The tabs under the header are the parts you'll explore next:

| Tab | What it shows |
|---|---|
| **Race** | every consumer gets data from every provider, timed |
| **3D view** | every call between the programs, in three dimensions |
| **Step by step** | one exchange, one call at a time |
| **Start-up** | how long each connector takes to start |
| **CPU and memory** | what each connector uses, and what that costs per year |
| **Who takes part** | the four companies and the shared services |
| **All numbers** | every number as a table |

> [!TIP]
> The chip stays below 4 of 4? See [Troubleshooting](../reference/troubleshooting.md).

## When you're done

```bash
docker compose down -v
```

This stops everything and removes the stored settings. The wallets live in memory, so
always start again after a `down -v`.

---

[← Start the dataspace](02-start.md) · [Home](../index.md) · [Next: 3 · Explore →](../explore/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
