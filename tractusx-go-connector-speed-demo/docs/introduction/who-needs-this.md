# Who needs this?

A connector is the door every company uses to share data in Catena-X. When that door is
slow, heavy or hard to use, **everyone** who exchanges data pays for it. Here is who feels
it most, and what the Tractus-X Go connector changes for them.

## Who has the problem

<div class="grid cards" markdown>

- 🏭 **Small and mid-sized suppliers**

    ---

    They must join the dataspace to keep their customers, but run a connector with little
    IT staff and a small budget. Today that means two Java processes, a database and a lot
    of tuning for a handful of exchanges a day.

    **What changes:** one small program, little memory, quick to start and to update.

- 🏢 **Operators and service providers**

    ---

    They run connectors for **many** companies (Business Application Providers, Enablement
    Services, Core Service Providers). Today that is one deployment per company, and the
    cost grows with every customer.

    **What changes:** one deployment serves many companies and dataspaces, kept apart.

- 🧑‍💻 **Application developers**

    ---

    They build the apps that use the data: traceability, product carbon footprint, quality.
    Today one exchange takes about ten management calls and waiting for state changes.

    **What changes:** two calls to get the data, and an answer in milliseconds, not seconds.

- 🧭 **Decision makers in Catena-X and Tractus-X**

    ---

    They choose what the network builds on. Every second an exchange takes is multiplied by
    millions of exchanges and thousands of companies.

    **What changes:** the race shows that the gain only comes when **both** sides run the
    same architecture, so the choice of one shared code base matters.

</div>

## The problem, in one sentence

> [!IMPORTANT]
> Data in a dataspace only moves as fast as the slower of the two connectors, so a slow,
> heavy connector costs time and money for every company it talks to, not just its owner.

## See it online, without installing anything

You don't need Docker to get a first look. A recorded run of this demo is published as a
static page:

**[Open the recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/)**

It shows two real races, recorded on 2026-12-15 on one laptop (Apple M3, 8 cores, 24 GB;
Docker Desktop with 8 CPUs and 8 GB): one with TX-EDC on its default settings and one with
TX-EDC tuned (`EDC_TUNED=true`). Switch between them above the lanes. You can browse every tab and every call, but you can't
start a new race there: for that, [deploy it yourself](../deploy/index.md) in about ten
minutes.

> [!NOTE]
> This tutorial is a **draft**. The online demo goes live once it is published on the
> Tractus-X tutorial site.

---

[← Why a Go connector](why-go.md) · [Home](../index.md) · [Next: 2 · Deploy →](../deploy/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
