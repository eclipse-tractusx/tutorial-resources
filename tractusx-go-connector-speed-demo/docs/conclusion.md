# 4 · Conclusion

You ran the race. Here is what it shows.

## Changing one side is not enough

Here every pairing is compared with TX-EDC → TX-EDC (Tractus-X EDC on both sides), once
with TX-EDC on its **default settings** and once **tuned** with
[`EDC_TUNED=true`](reference/options.md), which lowers the wait of its state machines from
1000 ms to 10 ms:

![How many times faster than TX-EDC → TX-EDC. Default settings: TX-EDC → Go 1.2×, Go → TX-EDC 3.0×, Go → Go 72.8×. Tuned: TX-EDC → Go 1.1×, Go → TX-EDC 10.7×, Go → Go 36.6×](assets/charts/times-faster.svg)

| Pairing | TX-EDC default | Compared with TX-EDC → TX-EDC | TX-EDC tuned | Compared with TX-EDC → TX-EDC |
|---|---|---|---|---|
| TX-EDC → TX-EDC | 6.04 s | | 2.34 s | |
| TX-EDC → Go | 5.03 s | 1.2× (17 % less time) | 2.20 s | 1.1× (6 % less time) |
| Go → TX-EDC | 2.03 s | 3.0× (66 % less time) | 219 ms | 10.7× (91 % less time) |
| **Go → Go** | **83 ms** | **72.8× (98.6 % less time)** | **64 ms** | **36.6× (97.3 % less time)** |

Recorded on 2026-12-15 on one laptop (Apple M3, 8 cores, 24 GB; Docker Desktop with 8 CPUs
and 8 GB), on this demo's stack: Tractus-X EDC 0.13.0, real DCP through one IdentityHub,
5 flows per pairing, one pairing at a time, each after a warm-up race. These are the two runs of
the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/),
which switches between them.

> [!IMPORTANT]
> **Against a tuned TX-EDC, Go → Go was 37× faster in this recording** (97 % less time to
> data), and 53× in a run on the same laptop the day before. Earlier figures of 95× were
> against TX-EDC with its default settings. Both numbers measure the time until the data arrives, not how fast each
> connector processes a request.

## TX-EDC tuned compared with its defaults

![Time to data with TX-EDC on its default settings and tuned. Go → Go 83 ms and 64 ms, Go → TX-EDC 2.03 s and 219 ms, TX-EDC → Go 5.03 s and 2.20 s, TX-EDC → TX-EDC 6.04 s and 2.34 s](assets/charts/tx-edc-tuned.svg)

| Pairing | TX-EDC default | TX-EDC tuned | Tuned compared with default |
|---|---|---|---|
| TX-EDC → TX-EDC | 6.04 s | 2.34 s | 2.6× faster (61 % less time) |
| TX-EDC → Go | 5.03 s | 2.20 s | 2.3× faster (56 % less time) |
| Go → TX-EDC | 2.03 s | 219 ms | 9.3× faster (89 % less time) |
| Go → Go | 83 ms | 64 ms | no change: run-to-run noise, the Go connector has no such setting |

What this tells you:

- **More than half of TX-EDC → TX-EDC's time is the default wait.** Tuning takes it from
  6.0 s to 2.3 s.
- **Against a tuned TX-EDC, Go → Go was 37× to 53× faster** in our runs, not 95×. Go → Go
  itself moved between 44 ms and 83 ms from run to run, and the ratio moves with it: read
  the ratio as a rough size, not as a property of either connector.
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
