# Start the dataspace

> [!WARNING]
> **These steps do not work at the moment.** The Tractus-X Go connector is not published
> yet. A pre-release image was provided for the Tractus-X Community Days only, and the
> Compose file no longer names it, so `docker compose up` stops with an error. The steps
> work again once the connector has a published image. Until then, go on to
> [3 · Explore](../explore/index.md) with the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/).

```bash
docker compose up --build
```

The first time, this downloads the images and builds the Tractus-X EDC runtime and the
dashboard: about **5 minutes**. Later starts take under a minute.

## What starts, in order

Compose starts eleven containers. You don't have to do anything, but this is what you see
scroll by:

```mermaid
flowchart LR
    A["Base<br/><small>network · Postgres · Vault</small>"] --> B["Trust services<br/><small>IssuerService · IdentityHub · BDRS</small>"]
    B --> C["Seed job<br/><small>wallets, credentials,<br/>BPN entries</small>"]
    C --> D["Four connectors<br/><small>2 × Go · 2 × Tractus-X EDC</small>"]
    D --> E["Dashboard"]
```

1. **Base**: the shared network, the IssuerService's database and a Vault for secrets.
2. **Trust services**: the Tractus-X IssuerService, IdentityHub and BDRS.
3. **Seed job**: runs once. It creates a wallet for each company, issues its credentials
   and registers its BPN. Then it exits with code 0.
4. **Four connectors**: Alice and Bob on the Tractus-X Go connector, and a provider and a
   consumer on Tractus-X EDC.
5. **Dashboard**: the page you open next.

## When is it ready?

When all four connectors answer, the log ends with:

```text
================================================================
  The speed demo is ready. Open http://localhost:8800
================================================================
```

> [!TIP]
> Want your terminal back? Start with `docker compose up --build -d`, then follow only the
> dashboard: `docker compose logs -f dashboard`.

> [!NOTE]
> Warnings like `Management API V3 has been deprecated` come from Tractus-X EDC each time
> its v3 API is called, so they show up while a race runs. They are harmless.

---

[← Get ready](01-get-ready.md) · [Home](../index.md) · [Next: Open the dashboard →](03-open.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
