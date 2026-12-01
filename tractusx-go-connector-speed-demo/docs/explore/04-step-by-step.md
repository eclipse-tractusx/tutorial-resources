# One exchange, step by step

Open the **Step by step** tab. Here **you** are the application: Alice shares her parts
list and Bob gets it, one call each time you press **Send**.

![Step by step: Bob reads Alice's data](../assets/screenshots/06-step-by-step.png)

Press the steps in order. Each one shows why it's needed, the exact request and the
answer:

```mermaid
flowchart TB
    S1["1 · Alice puts her data into her backend<br/><small>PUT, no connector yet</small>"]
    S2["2 · Alice publishes an offer<br/><small>PUT /offers/{id}</small>"]
    S3["3 · Bob looks into Alice's catalog<br/><small>POST /catalog/query</small>"]
    S4["4 · Bob asks for access<br/><small>POST /access</small>"]
    S5["5 · Bob checks the access<br/><small>GET /access/{id} until READY</small>"]
    S6["6 · Bob reads the data<br/><small>GET /access/{id}/data</small>"]
    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

In step 6 you get Alice's parts list back. Bob's connector added the token for you: the
application never handles one.

## Fast mode

Switch to **Fast mode** and start over. After Alice publishes her offer, Bob needs only
**one** call: `POST /data`. His connector negotiates, starts the transfer, waits until the
connection is open and returns Alice's data.

| | Calls to the connectors |
|---|---|
| Go connector, step by step | 4 |
| **Go connector, fast mode** | **2** |
| Tractus-X EDC | 10, some of them repeated |

---

[← Look behind the scenes](03-behind-the-scenes.md) · [Home](../index.md) · [Next: Start-up and footprint →](05-footprint.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
