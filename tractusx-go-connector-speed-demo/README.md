# Tractus-X Go Connector Speed Demo

> [!WARNING]
> **Draft.** This tutorial and the Tractus-X Go connector are in draft.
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

A whole Tractus-X dataspace on one laptop, where the **Tractus-X Go connector** races
**Tractus-X EDC** in every pairing.

![The dashboard of the speed demo](docs/assets/screenshots/01-dashboard.png)

**Read it on the website:**
<https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/>,
or start here on GitHub: [docs/index.md](docs/index.md).

| Step | Pages |
|---|---|
| 1 · Introduction | [Two companies, one parts list](docs/introduction/two-companies.md) · [A dataspace in two minutes](docs/introduction/dataspace.md) · [Why a Go connector](docs/introduction/why-go.md) · [Who needs this?](docs/introduction/who-needs-this.md) |
| 2 · Deploy | [Get ready](docs/deploy/01-get-ready.md) · [Start the dataspace](docs/deploy/02-start.md) · [Open the dashboard](docs/deploy/03-open.md) |
| 3 · Explore | [The four companies](docs/explore/01-who.md) · [The race](docs/explore/02-race.md) · [Behind the scenes](docs/explore/03-behind-the-scenes.md) · [Step by step](docs/explore/04-step-by-step.md) · [Footprint](docs/explore/05-footprint.md) |
| 4 · Conclusion | [One code base for all of us](docs/conclusion.md) |

In a hurry? Open the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/): it plays back two measured runs in the
dashboard, with no installation.

Starting the dataspace yourself (`cd resources && docker compose up --build`) needs a Go
connector image in `GO_CONNECTOR_IMAGE`. There is none until the connector is published.

| Folder | What it holds |
|---|---|
| [`docs/`](docs/) | the tutorial's pages, diagrams and screenshots |
| [`resources/`](resources/) | everything the demo runs: Compose file, settings, dashboard |
| `mkdocs.yml`, `hooks/` | the website (`mkdocs serve` to preview) |

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
