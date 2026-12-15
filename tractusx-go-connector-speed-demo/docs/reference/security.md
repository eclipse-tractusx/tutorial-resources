# Security

This is a development setup for **one laptop**. Don't expose it.

- Every port is bound to `127.0.0.1`, so only your machine can reach it.
- It uses plain HTTP, fixed development keys, a Vault in development mode and Tractus-X
  TX-EDC management APIs without an API key.
- The dashboard mounts the Docker socket, which is equivalent to root on your machine. It
  uses it only to restart the four connectors for the cold start and to read their CPU and
  memory.
- The dashboard reads the traffic between the programs to show the calls. It hides tokens,
  credentials and secrets before it shows or keeps any call.

---

[← Troubleshooting](troubleshooting.md) · [Home](../index.md) · [Next: The files →](files.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
