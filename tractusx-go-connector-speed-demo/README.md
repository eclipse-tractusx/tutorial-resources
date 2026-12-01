<!--
  Copyright (c) 2026 Catena-X Automotive Network e.V.
  Copyright (c) 2026 Contributors to the Eclipse Foundation

  See the NOTICE file(s) distributed with this work for additional
  information regarding copyright ownership.

  This work is made available under the terms of the
  Creative Commons Attribution 4.0 International (CC-BY-4.0) license,
  which is available at
  https://creativecommons.org/licenses/by/4.0/legalcode.

  AI Disclosure: This file was written with an AI assistant.
  The AI-generated portions are made available under CC0-1.0. The human
  contributor has reviewed and verified the content.

  SPDX-License-Identifier: CC-BY-4.0 AND CC0-1.0
-->

# Tractus-X Go Connector Speed Demo

> [!WARNING]
> **Draft.** This tutorial and the Tractus-X Go connector are in draft.
> Things may change, break or be missing. Feedback is welcome.

Run a whole Catena-X dataspace on your laptop and watch two connectors
side by side: the **Tractus-X Go connector** and **Tractus-X EDC**. They
exchange data with each other, and a dashboard times every step.

![The dashboard, live with four connectors](screenshots/01-dashboard.png)

## What this tutorial covers

1. [Why this demo exists](#why-this-demo-exists): its purpose and mission
2. [Why a Tractus-X Go connector](#why-a-tractus-x-go-connector)
3. [Deploy the demo](deployment.md): from an empty machine to the dashboard
4. [How the demo works](how-it-works.md): who is in it, what a race
   measures, and what each part of the page shows
5. [Resources](resources/): everything the demo needs, in one folder
6. [The conclusion](#the-conclusion-one-code-base-one-architecture): why we should all build on one code base

Plan for about 15 minutes. Most of it is the first build.

## Why this demo exists

A dataspace only works if companies actually join it. Every company that
joins Catena-X runs a connector, and every data exchange goes through two
of them: the consumer's and the provider's. How fast a connector is, how
much it costs to run, and how easy it is to use add up in every company and
every exchange.

The **mission** of this demo is to make that visible, not just claimed. It
runs the Tractus-X Go connector and Tractus-X EDC in **one** dataspace, with the same
identity and trust services (Tractus-X IssuerService, IdentityHub and BDRS),
over the same protocols (Dataspace Protocol 2025-1 and the Decentralized
Claims Protocol). Then it lets them exchange data in every combination:

| Consumer | Provider |
|---|---|
| Tractus-X Go connector | Tractus-X Go connector |
| Tractus-X Go connector | Tractus-X EDC |
| Tractus-X EDC | Tractus-X Go connector |
| Tractus-X EDC | Tractus-X EDC |

The two mixed pairings show that the connectors are **interoperable**: a
company can pick either one and still exchange data with every partner. The
other two show what the choice changes: how long it takes until the data
arrives, how many calls an application makes, and how much CPU and memory
each connector uses.

The demo is for **showing**, not for benchmarking. It runs on one machine,
so its live numbers move with whatever else that machine is doing. The
measured results are in the Tractus-X Go connector's repository.

## Why a Tractus-X Go connector

Tractus-X EDC is the reference connector of Catena-X, and the Tractus-X Go connector
doesn't replace the standards it implements. It speaks the same protocols,
DSP 2025-1 and DCP 1.0, with the same Catena-X policies and credentials. It
is built differently:

- **Event-driven.** Each step of a negotiation or a transfer runs as soon as
  the step before it is saved. EDC instead runs state machines that check
  for work in a polling loop. Most of the speed difference comes from this
  design choice, not from the language.
- **One small binary.** It starts in milliseconds and uses tens of
  megabytes of memory, not hundreds. Every company runs at least one
  connector, so this matters most for small and medium-sized companies,
  and for anyone who runs many of them.
- **A short API for applications.** With the Simple Management API, an
  application asks for data and gets it: one call publishes an offer, and
  one call (`POST /data`) negotiates, starts the transfer and returns the
  data. The same exchange takes ten calls on Tractus-X EDC, some of them
  repeated until a state is reached.
- **Multi-tenant and multi-dataspace.** One deployment can serve several
  companies and several dataspaces.

Measured on one machine, with in-memory stores and mock identity, against
Eclipse EDC 0.17.0 (the base of Tractus-X EDC 0.13.0):

| | Tractus-X Go connector | EDC 0.17 |
|---|---|---|
| Time to data (catalog → contract → transfer → first byte) | 12 ms | 6.01 s |
| CPU per flow | 5.7 ms | 1.27 s |
| Memory, two processes | 32 MiB | 952 MiB |
| Start-up | 22 ms | 2.1 s |

In a hosted deployment, both connectors are slower and the ratios shrink.
The dashboard lets you see the difference for yourself, live, with real
DCP and Tractus-X services.

## The conclusion: one code base, one architecture

The race shows where the speed comes from. In the run in
[How the demo works](how-it-works.md#the-race):

| Pairing | Time to data | Compared with EDC → EDC |
|---|---|---|
| EDC → EDC | 6.03 s | |
| EDC → Go | 6.02 s | no faster |
| Go → EDC | 3.09 s | about half the time |
| **Go → Go** | **1.00 s** | **6× faster** |

Replacing the connector on only one side gains half at best, and
sometimes nothing: an exchange waits for the slower of its two connectors.
The big gain only comes when **both** sides run the same, event-driven
architecture.

So the message of this demo is: **let's all build on the same connector code
base.** Interoperability through the standards keeps every company able to
exchange data with every partner. But speed, cost and simplicity come
from a shared architecture, and the community gets them only if it builds
that architecture together.

## Where things come from

| What | Where |
|---|---|
| The Tractus-X Go connector | [matbmoser/tractusx-go-connector](https://github.com/matbmoser/tractusx-go-connector), published as `ghcr.io/matbmoser/tractusx-go-connector/connector-catenax` |
| Tractus-X EDC | built from Maven Central in [resources/edc](resources/edc): Eclipse EDC 0.17.0 with the Tractus-X EDC 0.13.0 modules |
| IssuerService, IdentityHub, BDRS | the published `tractusx/*` images on Docker Hub |
| The dashboard | [resources/dashboard](resources/dashboard): Node.js with no dependencies, plus three.js for the 3D view |

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).
The code in [resources](resources/) is licensed under Apache-2.0.

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
