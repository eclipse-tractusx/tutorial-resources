# A dataspace in two minutes

A Tractus-X dataspace has two kinds of programs: the **connectors** of the companies, and
the **trust services** they all share.

```mermaid
flowchart TB
    subgraph trust["Shared trust services"]
        direction LR
        Issuer["IssuerService<br/><small>issues credentials</small>"]
        Hub["IdentityHub<br/><small>holds the wallets</small>"]
        BDRS["BDRS<br/><small>BPN → DID</small>"]
    end
    subgraph bob["Bob's company"]
        BobApp["Application"] --> BobC["Connector"]
    end
    subgraph alice["Alice's company"]
        AliceC["Connector"] --> Backend[("Backend<br/>with the data")]
    end
    BobC <-->|"Dataspace Protocol"| AliceC
    BobC -.->|"tokens and credentials"| Hub
    AliceC -.->|"checks Bob's credentials"| Hub
    BobC -.-> BDRS
    Hub -.- Issuer
```

- The **IssuerService** gives each company its credentials: "member of Catena-X", "this is
  my BPN".
- The **IdentityHub** keeps each company's credentials in a wallet and hands out tokens.
- **BDRS** turns a company's BPN (its business partner number) into its DID, its
  identity on the network.

## One exchange, four steps

When Bob wants Alice's data, the two connectors go through four steps. They all follow the
same standards, the **Dataspace Protocol** (DSP 2025-1) and the **Decentralized Claims
Protocol** (DCP 1.0):

```mermaid
sequenceDiagram
    participant App as Bob's application
    participant B as Bob's connector
    participant A as Alice's connector
    participant D as Alice's backend
    App->>B: 1 · Catalog: what does Alice offer?
    B->>A: catalog request (with Bob's credentials)
    App->>B: 2 · Contract: I accept Alice's terms
    B->>A: contract negotiation
    A-->>B: agreed
    App->>B: 3 · Transfer: start it
    B->>A: transfer request
    A-->>B: address and token
    App->>A: 4 · Data: read it
    A->>D: fetch the parts list
    A-->>App: Alice's parts list
```

The race in this demo times exactly these four steps: from the catalog request to the
first byte of data. We call it the **time to data**.

Because the steps follow standards, any two connectors can talk to each other, even if
different companies wrote them. That's what makes the race possible.

---

[← Two companies, one parts list](two-companies.md) · [Home](../index.md) · [Next: Why a Go connector →](why-go.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
