# 4 · Conclusion

You ran the race. Here is what it shows.

## Changing one side is not enough

The same run as in [Run the race](explore/02-race.md), compared with EDC → EDC:

![How many times faster than EDC → EDC: EDC → Go 1.4×, Go → EDC 2.3×, Go → Go 85×](assets/charts/times-faster.svg)

| Pairing | Time to data | Compared with EDC → EDC |
|---|---|---|
| EDC → EDC | 7.06 s | |
| EDC → Go | 5.05 s | 1.4× faster |
| Go → EDC | 3.03 s | 2.3× faster |
| **Go → Go** | **83 ms** | **85× faster** |

Measured on 2026-11-20 on one laptop, on this demo's stack: Tractus-X EDC 0.13.0, real DCP
through one IdentityHub, 5 flows per pairing, one pairing at a time.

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
- **Read the code.** The Tractus-X Go connector:
  [matbmoser/tractusx-go-connector](https://github.com/matbmoser/tractusx-go-connector).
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
