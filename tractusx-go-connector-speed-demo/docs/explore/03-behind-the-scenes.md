# Look behind the scenes

Why is one pairing so much faster? Look at the calls.

## The calls under each lane

Under each lane, the dashboard lists **every HTTP call** of the flow: from the application
to its connector, between the two connectors, and from each connector to the IdentityHub,
BDRS, the Vault and the backend. Press a row to see what was sent and what came back.
Tokens and secrets are hidden.

![The calls of one flow](../assets/screenshots/04-race-calls.png)

The dashboard reads these calls off the network, with Wireshark's command line, so it
sees what really happens between the programs.

## Asking versus waiting

The biggest difference is how the application learns that a step is done:

```mermaid
sequenceDiagram
    participant A as Application
    participant G as Go connector
    Note over A,G: Tractus-X Go connector
    A->>G: POST /access?wait=60s
    G-->>A: READY (one answer, when it's done)
```

```mermaid
sequenceDiagram
    participant A as Application
    participant E as Tractus-X EDC
    Note over A,E: Tractus-X EDC
    A->>E: POST /edrs
    loop every 10 ms until FINALIZED
        A->>E: is the negotiation done?
    end
    loop every 10 ms until listed
        A->>E: is the EDR there?
    end
    A->>E: GET the data address
```

The Go connector **waits for you** and answers once the access is ready. With Tractus-X
EDC (TX-EDC), the application **keeps asking**. The dashboard shows a repeated call as one row with
its count, so you can see how often it asked.

## The 3D view

Open the **3D view** tab. It shows the same calls in three dimensions: each company stands
on its own ground, the shared trust services float above, and every line runs from the
caller to the program that answers. The number on a line is the number of requests.

![Who calls whom, in 3D](../assets/screenshots/05-3d-view.png)

- **Drag** to turn the view. **Press** a program or a line to see its calls.
- The buttons at the top show **one pairing at a time**. Compare Go → Go with TX-EDC → TX-EDC.
- **Full view** fills the screen, which helps when you present.

---

[← Run the race](02-race.md) · [Home](../index.md) · [Next: One exchange, step by step →](04-step-by-step.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
