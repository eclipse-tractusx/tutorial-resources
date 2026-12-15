# Run the race

Open the **Race** tab and press **Start the race**.

Every consumer now gets data from every provider. That makes **four pairings**:

| Pairing | Consumer | Provider |
|---|---|---|
| Go → Go | Bob | Alice |
| Go → TX-EDC | Bob | TX-EDC provider |
| TX-EDC → Go | TX-EDC consumer | Alice |
| TX-EDC → TX-EDC | TX-EDC consumer | TX-EDC provider |

![A finished race](../assets/screenshots/03-race.png)

## How to read a lane

Each pairing has a **lane**. A lane has one bar per **flow**: one complete exchange, from
the catalog request to the first byte of data (the four steps from
[A dataspace in two minutes](../introduction/dataspace.md#one-exchange-four-steps)). Every flow
uses a new dataset, so no contract is reused. The big number on the right is the
**median** flow.

> [!TIP]
> Run the race twice. The first race after a start warms up caches and connections, so
> it is slower. The second shows the real speed.

## What you'll see

On the machine this tutorial was written on, the medians looked like this:

![Time to data per pairing: Go → Go 83 ms, Go → TX-EDC 2.03 s, TX-EDC → Go 5.03 s, TX-EDC → TX-EDC 6.04 s](../assets/charts/time-to-data.svg)

| Pairing | Time to data |
|---|---|
| **Go → Go** | **83 ms** |
| Go → TX-EDC | 2.03 s |
| TX-EDC → Go | 5.03 s |
| TX-EDC → TX-EDC | 6.04 s |

You can also browse this exact run online: the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).

Your numbers will differ: everything shares your laptop's CPUs. **Compare the ratios, not
the absolute times.**

> [!NOTE]
> These numbers use Tractus-X EDC's **default settings**, where its state machines wait
> 1000 ms between two runs. About half of the time in TX-EDC → TX-EDC is that wait. With
> [`EDC_TUNED=true`](../reference/options.md), TX-EDC → TX-EDC took 2.34 s and Go → Go 64 ms on
> the same laptop: 37× instead of 73×. The recorded demo has both runs: switch between them
> above the lanes. See the
> [conclusion](../conclusion.md#tx-edc-tuned-compared-with-its-defaults) for all pairings.

Look at the two mixed pairings. A Go connector on **one** side helps a little. The big jump
only comes when **both** sides run the Go connector. Keep that in mind for the
[conclusion](../conclusion.md).

## Try the switches

- **Flows per pairing**: 1, 3 or 5. More flows give a steadier median.
- **One pairing at a time**: runs the pairings one after the other instead of all at once,
  so they don't compete for CPU.
- **Data consumption / Data provisioning / Both together**: by default the lanes count the
  consumer's side. *Data provisioning* times how long the provider takes to publish one
  offer: one call on the Go connector, four on Tractus-X EDC.

---

[← Meet the four companies](01-who.md) · [Home](../index.md) · [Next: Look behind the scenes →](03-behind-the-scenes.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
