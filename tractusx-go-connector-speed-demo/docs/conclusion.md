# 4 · Conclusion

You ran the race. Here is what it shows.

## Changing one side is not enough

Here every pairing is compared with TX-EDC → TX-EDC (Tractus-X EDC on both sides), once
with TX-EDC on its **default settings** and once **tuned** with
[`EDC_TUNED=true`](reference/options.md), which lowers the wait of its state machines from
1000 ms to 10 ms:

![How many times faster than TX-EDC → TX-EDC. Default settings: TX-EDC → Go 1.0×, Go → TX-EDC 2.5×, Go → Go 90.5×. Tuned: TX-EDC → Go 1.1×, Go → TX-EDC 10.9×, Go → Go 52.7×](assets/charts/times-faster.svg)

| Pairing | TX-EDC default | Compared with TX-EDC → TX-EDC | TX-EDC tuned | Compared with TX-EDC → TX-EDC |
|---|---|---|---|---|
| TX-EDC → TX-EDC | 5.02 s | | 2.29 s | |
| TX-EDC → Go | 5.04 s | 1.0× (0 % less time) | 2.18 s | 1.1× (5 % less time) |
| Go → TX-EDC | 2.04 s | 2.5× (59 % less time) | 210 ms | 10.9× (91 % less time) |
| **Go → Go** | **56 ms** | **90.5× (98.9 % less time)** | **44 ms** | **52.7× (98.1 % less time)** |

Measured on 2026-12-14 on one laptop (Apple M3, 8 cores, 24 GB; Docker Desktop with 8 CPUs
and 8 GB), on this demo's stack: Tractus-X EDC 0.13.0, real DCP through one IdentityHub,
5 flows per pairing, one pairing at a time, each after a warm-up race.

> [!IMPORTANT]
> **Against a tuned TX-EDC, Go → Go is about 50× faster** (98 % less time to data). The
> 95× of the [recorded run](explore/02-race.md) is against TX-EDC with its default
> settings. Both numbers measure the time until the data arrives, not how fast each
> connector processes a request.

## TX-EDC tuned compared with its defaults

![Time to data with TX-EDC on its default settings and tuned. Go → Go 56 ms and 44 ms, Go → TX-EDC 2.04 s and 210 ms, TX-EDC → Go 5.04 s and 2.18 s, TX-EDC → TX-EDC 5.02 s and 2.29 s](assets/charts/tx-edc-tuned.svg)

| Pairing | TX-EDC default | TX-EDC tuned | Tuned compared with default |
|---|---|---|---|
| TX-EDC → TX-EDC | 5.02 s | 2.29 s | 2.2× faster (54 % less time) |
| TX-EDC → Go | 5.04 s | 2.18 s | 2.3× faster (57 % less time) |
| Go → TX-EDC | 2.04 s | 210 ms | 9.7× faster (90 % less time) |
| Go → Go | 56 ms | 44 ms | no change: run-to-run noise, the Go connector has no such setting |

What this tells you:

- **About half of TX-EDC → TX-EDC's time is the default wait.** Tuning takes it from
  5.0 s to 2.3 s.
- **Against a tuned TX-EDC, Go → Go is about 50× faster**, not 95×. Go → Go itself moved
  between 44 ms and 56 ms from run to run, so read it as "about", not as an exact figure.
- **A tuned TX-EDC consumer still spends about 2 seconds** in the negotiation, while a
  tuned TX-EDC provider with a Go consumer needs about 200 ms. We have not found the cause
  yet. If it is another default wait that `EDC_TUNED` does not cover, a fully tuned
  TX-EDC would close more of the gap.
- Part of the gap is a real difference in design: the Go connector answers the
  application once, when the access is ready, while with TX-EDC the application keeps
  asking (see [Look behind the scenes](explore/03-behind-the-scenes.md)).
- Five flows per pairing on one laptop are a small sample, and upstream Eclipse Dataspace
  Components (EDC) was not measured.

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
  still in a private repository. Follow the
  [request for its repository](https://github.com/eclipse-tractusx/.eclipsefdn/pull/163).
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
