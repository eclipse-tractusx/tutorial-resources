# Meet the four companies

Open the **Who takes part** tab.

![Who takes part](../assets/screenshots/02-who-takes-part.png)

The dataspace has four companies, two on each connector:

```mermaid
flowchart LR
    subgraph consumers["Consumers: want data"]
        Bob["Bob<br/><small>Tractus-X Go connector</small>"]
        EC["TX-EDC consumer<br/><small>Tractus-X EDC</small>"]
    end
    subgraph providers["Providers: offer data"]
        Alice["Alice<br/><small>Tractus-X Go connector</small>"]
        EP["TX-EDC provider<br/><small>Tractus-X EDC</small>"]
    end
    Bob --> Alice
    Bob --> EP
    EC --> Alice
    EC --> EP
```

| Company | Connector | Role | BPNL |
|---|---|---|---|
| Alice | Tractus-X Go connector | provider | BPNL000000000001 |
| Bob | Tractus-X Go connector | consumer | BPNL000000000002 |
| TX-EDC provider | Tractus-X EDC | provider | BPNL00000000E001 |
| TX-EDC consumer | Tractus-X EDC | consumer | BPNL00000000E002 |

All four share one IssuerService, one IdentityHub and one BDRS, as companies in a real
dataspace would. There is no mock identity: every exchange checks real credentials.

Each provider keeps its data, a parts list of about 1 KiB, in a **backend** of its own, a
plain web server inside the company. The connector fetches the data from there when a
consumer reads it.

---

[← 3 · Explore](index.md) · [Home](../index.md) · [Next: Run the race →](02-race.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
