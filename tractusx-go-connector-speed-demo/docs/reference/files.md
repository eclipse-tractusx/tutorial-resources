# The files

Everything the demo needs is in the [`resources`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources) folder.

| File | What it is |
|---|---|
| [`compose.yaml`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/compose.yaml) | the whole dataspace: eleven containers |
| [`connectors/`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/connectors) | the settings of Alice's and Bob's Tractus-X Go connectors |
| [`edc/`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/edc) | the Tractus-X EDC runtime: Eclipse EDC 0.17.0 with the Tractus-X EDC 0.13.0 modules, built with Maven |
| [`identityhub/`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/identityhub) | the settings of the IssuerService and the IdentityHub |
| [`issuer-db.sql`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/issuer-db.sql) | the IssuerService's database schema |
| [`dashboard/seed.mjs`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/dashboard/seed.mjs) | the job that sets up wallets, credentials and BPN entries |
| [`dashboard/`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/dashboard) | the dashboard: Node.js with no dependencies, plus [three.js](https://threejs.org/) (MIT) for the 3D view |
| [`images/`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/tractusx-go-connector-speed-demo/resources/images) | the Eclipse Tractus-X logo |

Where the programs come from:

| Program | Source |
|---|---|
| Tractus-X Go connector | the image you name in `GO_CONNECTOR_IMAGE`. There is none yet: the connector is being prepared for its initial contribution. The recorded demo was measured with the pre-release image `v0.1.0`, which was provided for the Tractus-X Community Days only |
| Tractus-X EDC | built from Maven Central |
| IssuerService, IdentityHub, BDRS | the `tractusx/*` images on Docker Hub |

---

[← Security](security.md) · [Home](../index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
