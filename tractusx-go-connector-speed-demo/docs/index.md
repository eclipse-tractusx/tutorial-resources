# Tractus-X Go Connector Speed Demo

> [!WARNING]
> **Draft.** This tutorial and the Tractus-X Go connector are in draft. Things may change,
> break or be missing. Feedback is welcome.
>
> **The Tractus-X Go connector is not published yet.** It is being prepared for its initial
> contribution to Eclipse Tractus-X: follow the
> [request for its repository](https://github.com/eclipse-tractusx/.eclipsefdn/pull/163). Until now it was developed in a private repository,
> where we experimented with it. Its code, features and results may change before and during
> the contribution.
>
> **You cannot run the dataspace yourself at the moment.** A pre-release container image of
> the Go connector was provided for the Tractus-X Community Days only, and the tutorial no
> longer uses it. Until the connector is published, follow the tutorial with the
> [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).
>
> **The race compares against Tractus-X EDC only.** It does not measure the upstream
> Eclipse Dataspace Components (EDC), which may already include optimizations that
> improve performance and are not yet part of Tractus-X EDC.

**Two companies want to share a parts list. How long should that take?**

This tutorial is about a whole Tractus-X dataspace on one laptop. Two connectors do the
same job side by side, the **Tractus-X Go connector** and **Tractus-X EDC**, and you watch
them race.

![The dashboard of the speed demo with four connectors, from its recorded run](assets/screenshots/01-dashboard.png)

> [!TIP]
> Open the [recorded demo online](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/): it plays back two measured runs in the
> dashboard, with no installation. Read [Who needs this?](introduction/who-needs-this.md)
> to see who it is for.

## Your path

The tabs at the top lead you from left to right. Follow them in order.

```mermaid
flowchart LR
    A["1 · Introduction<br/><small>why this demo exists</small>"] --> B["2 · Deploy<br/><small>once the connector is published</small>"]
    B --> C["3 · Explore<br/><small>race the connectors</small>"]
    C --> D["4 · Conclusion<br/><small>what the race tells us</small>"]
```

| Step | What you do | Time |
|---|---|---|
| [1 · Introduction](introduction/index.md) | Read why the demo exists and what a dataspace is | 5 min |
| [2 · Deploy](deploy/index.md) | Start the dataspace with Docker Compose. Not possible until the Go connector is published: skip to step 3 with the recorded demo | 10 min |
| [3 · Explore](explore/index.md) | Run the race and look behind the scenes | 15 min |
| [4 · Conclusion](conclusion.md) | See what the numbers mean | 2 min |

**You need** a browser for the recorded demo. To start the dataspace yourself, once the
connector is published: a laptop with Docker, 4 CPUs and 6 GB of memory for Docker. No
Java, Go or Node.js: everything runs in containers.

**Level:** intermediate. You know what a dataspace connector is, or you will after
step 1.

---

[Next: 1 · Introduction →](introduction/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
