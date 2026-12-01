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

# How the Tractus-X Go Connector Speed Demo works

> [!WARNING]
> **Draft.** This tutorial and the Tractus-X Go connector are in draft.

[← Back to the overview](README.md) · [Deploy the demo](deployment.md)

## Who takes part

Four companies, each with its own connector and its own BPNL:

| Participant | Connector | Role | BPNL | On your machine |
|---|---|---|---|---|
| Alice | Tractus-X Go connector | provider | BPNL000000000001 | localhost:8080 |
| Bob | Tractus-X Go connector | consumer | BPNL000000000002 | localhost:9080 |
| EDC provider | Tractus-X EDC | provider | BPNL00000000E001 | localhost:11193 (management) |
| EDC consumer | Tractus-X EDC | consumer | BPNL00000000E002 | localhost:12193 (management) |

All four share the trust services of a real Catena-X dataspace:

- the **Tractus-X IssuerService**, which issues the Catena-X credentials
  (membership and BPN);
- the **Tractus-X IdentityHub**, which holds the wallets of all four
  participants and issues their tokens (STS);
- the **Tractus-X BDRS**, which turns a BPN into the company's DID.

There is no mock identity: every contract negotiation uses the Decentralized
Claims Protocol, with real verifiable credentials.

Each provider keeps its data in a **backend** of its own, a plain HTTP
server like the one a company has in its own network. The data is a parts
list, a JSON document of about 1 KiB. Data is exchanged with the
HttpData-PULL method: the consumer gets an address and a token, reads the
data from the provider's data plane, and the provider's data plane fetches
it from the backend.

![Who takes part](screenshots/02-who-takes-part.png)

## The race

**Start the race** makes every consumer get data from every provider:

| Pairing | Consumer | Provider |
|---|---|---|
| Go → Go | Bob | Alice |
| Go → EDC | Bob | EDC provider |
| EDC → Go | EDC consumer | Alice |
| EDC → EDC | EDC consumer | EDC provider |

Each pairing runs one, three or five **flows**. A flow is what a consumer's
application does to get data, and its time counts all of it:

1. **Catalog**: ask the provider's catalog for the offer.
2. **Contract agreed**: negotiate a contract for it (DSP, with DCP for the
   credentials).
3. **Data address**: start the transfer and get the address and token.
4. **First byte**: read the data from the provider's data plane.

Every flow uses a new dataset, so no contract is ever reused. A lane shows
one bar per flow and a last bar for the median flow. Next to its time,
each lane says how it compares to the fastest.

![A finished race](screenshots/03-race.png)

In the run above, Go → Go had its data in 1.00 s and EDC → EDC in 6.03 s.
The mixed pairings were in between (Go → EDC 3.09 s, EDC → Go 6.02 s):
**a connector is only as fast as the slower of the two.** Your numbers will
differ, because everything shares one machine. Compare the ratios, not
the absolute times.

This is the demo's main point. Changing the connector on one side gains
half at best: EDC → Go is no faster than EDC → EDC. Only when both sides
share the same architecture is the exchange several times faster. That's
why we propose that everyone builds on one connector code base; see
[the conclusion](README.md#the-conclusion-one-code-base-one-architecture).

The switch above the lanes picks what is counted:

- **Data consumption** (the default): the consumer's side, as above.
- **Data provisioning**: the time to publish one offer with its policies.
  That's one call on the Tractus-X Go connector (`PUT /offers/{id}`), and
  four on Tractus-X EDC (an asset, two policy definitions and a contract
  definition).
- **Both together**: provisioning followed by consumption.

### The calls behind each flow

Under each lane, the dashboard lists **every HTTP call** of the flow, as it
happens: from the application to its connector, between the two connectors
(DSP), and from each connector to the IdentityHub, IssuerService, BDRS, the
Vault and the backend. Press a row to see what was sent and what came back.
Tokens and secrets are hidden.

![The calls of one flow](screenshots/04-race-calls.png)

The dashboard reads these calls off the network with
[tshark](https://www.wireshark.org/docs/man-pages/tshark.html). Everything
in the demo is plain HTTP inside one network namespace, so one capture
sees it all. Each program runs as a user of its own, so the dashboard can
tell who sent each call.

The difference in calls comes from how each application drives its
connector:

- **Tractus-X Go connector**, through the Simple Management API: one catalog
  request, then `POST /access?wait=60s`, which answers once the access is
  READY. One call, and the application doesn't poll.
- **Tractus-X EDC**, through Management API v3 and the Tractus-X EDR API:
  the catalog request and `POST /edrs`. Then the application asks every
  10 ms until the negotiation is FINALIZED and the EDR is listed, and
  finally reads the EDR's data address.

## 3D view: who calls whom

The same calls, drawn in three dimensions. Each company stands on its own
ground, as it would in a real dataspace: the consumers on the left, the
providers on the right, each with its application and backend. The shared
identity and trust services float above. A line runs from the caller to
the program that answers, and its number is the number of requests.
Orange lines show the way the data takes back to the application.

![Who calls whom, in 3D](screenshots/05-3d-view.png)

Drag to turn the view, and press a program or a line to see its calls.
The buttons at the top show one pairing at a time. **Full view** fills the
screen, which helps when you present.

## Step by step

One exchange between Alice and Bob with the **Simple Management API**,
one call each time you press **Send**. Each step says why it's needed and
shows the exact request and answer, with API keys and tokens hidden:

| # | Who | Call | What it does |
|---|---|---|---|
| 1 | Alice | `PUT` at her backend | puts her parts list into her backend; no connector yet |
| 2 | Alice | `PUT /offers/{id}` | publishes a dataset: where its data is, and its access and usage policies |
| 3 | Bob | `POST /catalog/query` | finds the offer in Alice's catalog |
| 4 | Bob | `POST /access` | asks for access: his connector negotiates and starts the transfer |
| 5 | Bob | `GET /access/{id}` | checks until the state is `READY` |
| 6 | Bob | `GET /access/{id}/data` | reads Alice's data; his connector adds the token |
| 7 | Bob | `DELETE /access/{id}` | optional: ends the access |

![Step by step: Bob reads Alice's data](screenshots/06-step-by-step.png)

The **Fast mode** switch shows the shortest path: after Alice publishes her
offer, Bob calls `POST /data` once. His connector negotiates, starts the
transfer, waits until the connection is open, and answers with Alice's data.
On Tractus-X EDC, the same exchange takes ten calls.

## Start-up and footprint

**Cold start** (on the Start-up tab) stops the four connectors, starts
them together and times each one until it serves its management API.

![Cold start](screenshots/08-start-up.png)

**CPU and memory** shows what Docker reports for each connector, with a
short history, and the CPU each one used during the last race. Below that,
it estimates what this footprint costs per year at cloud prices, for a
number of connectors you choose.

![CPU and memory](screenshots/07-cpu-and-memory.png)

## Things to keep in mind

- **One machine.** All the programs share its CPUs, so the live numbers
  move with whatever else the machine is doing. For claims, use the
  measured benchmarks of the Tractus-X Go connector.
- **Replay.** When the dashboard reaches no connector, it replays measured
  results and says so on the page. `?replay=1` forces replay, and `?run=1`
  starts a race as soon as the page loads, which helps when you present.
- **A development setup.** Plain HTTP, fixed keys and a Vault in
  development mode: see [Security](deployment.md#security). Run it on your
  own machine only.

## The resources

| File | What it is |
|---|---|
| [`compose.yaml`](resources/compose.yaml) | the whole dataspace |
| [`connectors/alice.yaml`](resources/connectors/alice.yaml), [`bob.yaml`](resources/connectors/bob.yaml) | the two Tractus-X Go connectors' settings |
| [`edc/`](resources/edc/) | the Tractus-X EDC runtime: a Maven build of Eclipse EDC 0.17.0 with the Tractus-X EDC 0.13.0 modules, and its Dockerfile |
| [`identityhub/`](resources/identityhub/) | the settings of the IssuerService and the IdentityHub |
| [`issuer-db.sql`](resources/issuer-db.sql) | the IssuerService's database schema |
| [`dashboard/seed.mjs`](resources/dashboard/seed.mjs) | the one-off job that sets up wallets, credentials, BDRS and the EDC settings |
| [`dashboard/server.mjs`](resources/dashboard/server.mjs), [`lib/`](resources/dashboard/lib/), [`public/`](resources/dashboard/public/) | the dashboard: Node.js standard library only, plus [three.js](https://threejs.org/) (MIT) for the 3D view |
| [`dashboard/test/`](resources/dashboard/test/) | the dashboard's tests, with fake connectors: `node --test test/*.test.mjs` |
| [`images/`](resources/images/) | the Eclipse Tractus-X logo |
