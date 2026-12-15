# 2 · Deploy

> [!WARNING]
> **These steps do not work at the moment.** The Tractus-X Go connector is not published
> yet. A pre-release image was provided for the Tractus-X Community Days only, and the
> Compose file no longer names it, so `docker compose up` stops with an error. The steps
> work again once the connector has a published image. Until then, go on to
> [3 · Explore](../explore/index.md) with the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).

Now you put the whole dataspace on your laptop. It takes three steps and one command.

```mermaid
flowchart LR
    A["Get ready<br/><small>Docker and the files</small>"] --> B["Start the dataspace<br/><small>docker compose up</small>"] --> C["Open the dashboard<br/><small>localhost:8800</small>"]
```

1. [Get ready](01-get-ready.md): check Docker and get the files. 5 minutes.
2. [Start the dataspace](02-start.md): one command builds and starts eleven containers.
   5 minutes the first time.
3. [Open the dashboard](03-open.md): wait for "4 of 4 ready".

---

[← Who needs this?](../introduction/who-needs-this.md) · [Home](../index.md) · [Next: Get ready →](01-get-ready.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
