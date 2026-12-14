# 4 · Conclusion

You ran the race. Here is what it shows.

## Changing one side is not enough

The same run as in [Run the race](explore/02-race.md), compared with EDC → EDC, with
Tractus-X EDC on its **default settings**:

![How many times faster than EDC → EDC: EDC → Go 1.2×, Go → EDC 3.0×, Go → Go 95×](assets/charts/times-faster.svg)

| Pairing | Time to data | Compared with EDC → EDC |
|---|---|---|
| EDC → EDC | 6.04 s | |
| EDC → Go | 5.04 s | 1.2× faster |
| Go → EDC | 2.02 s | 3.0× faster |
| **Go → Go** | **63 ms** | **95× faster** |

Recorded on 2026-12-01 on one laptop (Apple M3, 8 cores, 24 GB; Docker Desktop with 8 CPUs and 8 GB), on this demo's stack: Tractus-X EDC 0.13.0, real DCP
through one IdentityHub, 5 flows per pairing, one pairing at a time.

> [!IMPORTANT]
> **Read the 95× with care.** It is one run, against Tractus-X EDC with its default
> settings, and it measures the time until the data arrives, not how fast each connector
> processes a request.
>
> - By default, Tractus-X EDC's state machines wait **1000 ms** between two runs. An
>   exchange passes through several of them, so most of EDC → EDC's 6 seconds is waiting,
>   not work.
> - With [`EDC_TUNED=true`](reference/options.md) that wait drops to 10 ms. Tractus-X EDC
>   then gets much faster and is still behind Go → Go, but this tutorial has no recorded
>   numbers for it, so the ratio against a tuned EDC is not known and is likely far
>   below 95×.
> - Part of the gap is a real difference in design: the Go connector answers the
>   application once, when the access is ready, while with Tractus-X EDC the application
>   keeps asking (see [Look behind the scenes](explore/03-behind-the-scenes.md)).
> - Five flows per pairing on one laptop are a small sample, and upstream Eclipse
>   Dataspace Components (EDC) was not measured.

An exchange always involves two connectors, and it waits for the slower one. Replacing the
connector on **one** side gains a little. The big gain only comes when **both** sides run
the same, event-driven architecture.

## So: one code base for all of us

**Let's build on the same connector code base.**

- The **standards** (DSP, DCP, the Catena-X policies) keep every company able to exchange
  data with every partner, whichever connector it runs. The mixed pairings in the race
  prove it.
- **Speed, cost and simplicity** come from the architecture. A company gets them only
  when its partners have them too, so the community gets them only if it builds that
  architecture together.

One code base also means one place to fix a bug, one security review, and one set of
improvements that reaches every company at once.

## What you can do next

- **Share it.** Run the demo in front of your team. `?run=1` in the address starts the
  race as soon as the page opens.
- **Follow the contribution.** The Tractus-X Go connector is not published yet: it is
  being prepared for its initial contribution to Eclipse Tractus-X, and its code is
  still in a private repository.
- **Give feedback.** This tutorial is a draft. Open an issue in
  [tutorial-resources](https://github.com/eclipse-tractusx/tutorial-resources/issues).

When you're done, stop the demo from the `resources` folder:

```bash
docker compose down -v
```

---

[← Start-up and footprint](explore/05-footprint.md) · [Home](index.md) · [Reference →](reference/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
