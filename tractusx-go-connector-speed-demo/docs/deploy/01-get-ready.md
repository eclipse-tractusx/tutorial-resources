# Get ready

> [!WARNING]
> **These steps do not work at the moment.** The Tractus-X Go connector is not published
> yet. A pre-release image was provided for the Tractus-X Community Days only, and the
> Compose file no longer names it, so `docker compose up` stops with an error. The steps
> work again once the connector has a published image. Until then, go on to
> [3 · Explore](../explore/index.md) with the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).

## What you need

- [ ] **Docker** with Compose v2: Docker Desktop on macOS or Windows, Docker Engine on
      Linux.
- [ ] At least **4 CPUs and 6 GB of memory** for Docker. In Docker Desktop: *Settings →
      Resources*.
- [ ] **git**.
- [ ] Free ports on `127.0.0.1`: **8800**, 8080, 9080, 11193, 12193 and 18180.

Check Docker:

```bash
docker compose version
```

It should print `Docker Compose version v2...`.

## Get the files

```bash
git clone https://github.com/eclipse-tractusx/tutorial-resources.git
```

```bash
cd tutorial-resources/tractusx-go-connector-speed-demo/resources
```

Everything the demo needs is in this `resources` folder: the Compose file, the settings of
every program and the dashboard. Run all the following commands from here.

---

[← 2 · Deploy](index.md) · [Home](../index.md) · [Next: Start the dataspace →](02-start.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
