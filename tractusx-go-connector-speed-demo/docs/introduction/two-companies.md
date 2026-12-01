# Two companies, one parts list

**Alice** makes brake calipers. **Bob** builds cars and needs Alice's parts list: which
parts, how many, and their carbon footprint.

In Catena-X, Alice doesn't email a spreadsheet. She offers the data in a **dataspace**:
Bob finds the offer, agrees to Alice's terms, and gets the data. Alice stays in control,
because every exchange runs under a contract.

Each of them runs a **connector**, the program that does all of this on their behalf. Every
exchange goes through **two** connectors: Bob's and Alice's.

```mermaid
flowchart LR
    BobApp["Bob's application"] -->|"I need the parts list"| BobC["Bob's connector"]
    BobC <-->|"find · agree · transfer"| AliceC["Alice's connector"]
    AliceC --> AliceData[("Alice's parts list")]
```

## Why speed matters

Every company that joins Catena-X runs a connector, and every exchange goes through two of
them. So the connector's speed, cost and ease of use add up across every company and every
exchange:

- **Speed.** How long until Bob has the data: milliseconds or seconds?
- **Cost.** How much CPU and memory each connector needs, every hour, at every company.
- **Simplicity.** How many calls an application has to make, and how hard they are to get
  right.

For a large company these are details. For a small supplier with one server, they decide
whether joining is worth it at all.

## The mission of this demo

**Show it, don't claim it.** The demo puts two connectors into one dataspace and lets them
exchange data in every combination, live, on your laptop. You see the times, the calls and
the CPU and memory, and you can draw your own conclusion.

---

[← 1 · Introduction](index.md) · [Home](../index.md) · [Next: A dataspace in two minutes →](dataspace.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
