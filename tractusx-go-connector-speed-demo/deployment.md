<!--
  Copyright (c) 2026 Catena-X Automotive Network e.V.
  Copyright (c) 2026 Contributors to the Eclipse Foundation

  See the NOTICE file(s) distributed with this work for additional
  information regarding copyright ownership.

  This work is made available under the terms of the
  Creative Commons Attribution 4.0 International (CC-BY-4.0) license,
  which is available at
  https://creativecommons.org/licenses/by/4.0/legalcode.

  AI Disclosure: This file was written with an AI assistant.
  The AI-generated portions are made available under CC0-1.0. The human
  contributor has reviewed and verified the content.

  SPDX-License-Identifier: CC-BY-4.0 AND CC0-1.0
-->

# Deploy the Tractus-X Go Connector Speed Demo

> [!WARNING]
> **Draft.** This tutorial and the Tractus-X Go connector are in draft.

[← Back to the overview](README.md)

## What you need

- **Docker** with Compose v2 (Docker Desktop on macOS or Windows, Docker
  Engine on Linux), with at least **4 CPUs and 6 GB of memory** available
  to Docker.
- **git**, to get this repository.
- A browser.
- Free ports on `127.0.0.1`: 8800, 8080, 9080, 11193, 12193 and 18180.

You don't need Java, Go or Node.js: everything builds and runs in
containers.

## 1. Get the resources

```bash
git clone https://github.com/eclipse-tractusx/tutorial-resources.git
```

```bash
cd tutorial-resources/tractusx-go-connector-speed-demo/resources
```

All further commands run from this `resources` folder.

## 2. Start the dataspace

```bash
docker compose up --build
```

The first run pulls the Tractus-X images and the Tractus-X Go connector, and builds
the Tractus-X EDC runtime and the dashboard. That takes a few minutes; later
runs start in under a minute.

Compose starts the services in this order:

1. `network`, `postgres` and `vault`: the shared network, the IssuerService's
   database, and a Vault in development mode.
2. `issuer`, `identityhub` and `bdrs`: the Tractus-X trust services.
3. `seed`, which runs once: it creates the credential types, a wallet,
   credentials and a BDRS entry for each participant, and writes the
   EDC runtimes' settings. It exits with code 0 when it's done.
4. `alice` and `bob` (Tractus-X Go connectors), and `edc-provider` and `edc-consumer`
   (Tractus-X EDC).
5. `dashboard`.

When all four connectors answer, the log ends with:

```text
================================================================
  The speed demo is ready. Open http://localhost:8800
================================================================
```

> **Tip.** To get your terminal back and see only the dashboard's output,
> start with `docker compose up --build -d` and then run
> `docker compose logs -f dashboard`.

## 3. Open the dashboard

Open <http://localhost:8800>. The chip in the top right corner counts the
connectors that are ready. Wait until it says **Live · 4 of 4 ready**.

![The top of the dashboard, with all four connectors ready](screenshots/01-dashboard.png)

Then press **Start the race**. [How the demo works](how-it-works.md) explains
what you see.

## 4. Stop it

```bash
docker compose down -v
```

`-v` also removes the volume with the EDC settings. The wallets live in
memory, so always start again from `down -v`; an `up` after a plain `stop`
has connectors without credentials.

## Options

| Setting | What it does |
|---|---|
| `GO_CONNECTOR_IMAGE=<image>` | uses another Tractus-X Go connector image, for example one you built yourself from the connector's repository: `docker build --build-arg RUNTIME=connector-catenax -t my-go-connector .` |
| `EDC_TUNED=true` | lowers EDC's state machine wait from 1000 ms to 10 ms, EDC's fastest setting. The seed job writes it once, so run `down -v` before you change it. |

For example:

```bash
EDC_TUNED=true docker compose up --build
```

## Troubleshooting

| What you see | What to do |
|---|---|
| The chip stays below "4 of 4 ready" | A Tractus-X EDC runtime sometimes starts without its DSP version endpoint. Restart that one: `docker compose restart edc-provider` (or `edc-consumer`). |
| `bind: address already in use` | Another program uses one of the ports above. Stop it, or stop the other Compose project that uses it. |
| `seed` exits with an error | The trust services weren't ready in time, for example on a slow first start. Run `docker compose down -v` and start again. |
| Errors in the issuer's log after a second `up` | Two runs shared one project, or a run was stopped halfway. Start clean with `docker compose down -v`. |
| `Management API V3 has been deprecated` warnings | Tractus-X EDC logs one each time someone calls its v3 management API, so you see them during a race. They are harmless. |
| The page says it replays measured numbers | The dashboard reaches no connector. Check `docker compose ps`; once a connector answers, the page goes live. |

## Security

This is a development setup for one laptop. **Don't expose it.** Every
port is bound to `127.0.0.1`. The setup uses plain HTTP, fixed development
keys, a Vault in development mode, and EDC management APIs without an API
key. The dashboard mounts the Docker socket (equivalent to root on the host)
so it can restart the four connectors for the cold start. It also reads the
traffic between the programs, and hides tokens and secrets before it
shows any call.
