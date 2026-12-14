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
> **Read the 95× with care.** It is one run against Tractus-X EDC with its **default
> settings**, and it measures the time until the data arrives, not how fast each connector
> processes a request. By default, Tractus-X EDC's state machines wait **1000 ms** between
> two runs, and an exchange passes through several of them. Against a tuned Tractus-X EDC
> the realistic figure is **about 50×**, as measured below.

## With Tractus-X EDC tuned

[`EDC_TUNED=true`](reference/options.md) lowers that wait to 10 ms. We ran the race twice
more on the same laptop on 2026-12-14, once with the defaults and once tuned, each time
after a warm-up race (medians of 5 flows, one pairing at a time):

| Pairing | EDC default | Compared with EDC → EDC | EDC tuned | Compared with EDC → EDC |
|---|---|---|---|---|
| EDC → EDC | 5.02 s | | 2.29 s | |
| EDC → Go | 5.04 s | 1.0× (0 % less time) | 2.18 s | 1.1× (5 % less time) |
| Go → EDC | 2.04 s | 2.5× (59 % less time) | 210 ms | 10.9× (91 % less time) |
| **Go → Go** | **56 ms** | **90× (98.9 % less time)** | **43 ms** | **53× (98.1 % less time)** |

And Tractus-X EDC tuned compared with its defaults:

| Pairing | EDC default | EDC tuned | Tuned compared with default |
|---|---|---|---|
| EDC → EDC | 5.02 s | 2.29 s | 2.2× faster (54 % less time) |
| Go → EDC | 2.04 s | 210 ms | 9.7× faster (90 % less time) |

What this tells you:

- **About half of EDC → EDC's time is the default wait.** Tuning takes it from 5.0 s to
  2.3 s.
- **Against a tuned Tractus-X EDC, Go → Go is about 50× faster** (98 % less time to data),
  not 95×. Go → Go itself moved between 43 ms and 56 ms from run to run, so read it as
  "about", not as an exact figure.
- **A tuned EDC consumer still spends about 2 seconds** in the negotiation, while a tuned
  EDC provider with a Go consumer needs about 200 ms. We have not found the cause yet. If
  it is another default wait that `EDC_TUNED` does not cover, a fully tuned Tractus-X EDC
  would close more of the gap.
- Part of the gap is a real difference in design: the Go connector answers the
  application once, when the access is ready, while with Tractus-X EDC the application
  keeps asking (see [Look behind the scenes](explore/03-behind-the-scenes.md)).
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
