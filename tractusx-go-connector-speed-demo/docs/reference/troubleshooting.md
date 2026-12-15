# Troubleshooting

| What you see | What to do |
|---|---|
| `required variable GO_CONNECTOR_IMAGE is missing a value` | The Tractus-X Go connector is not published yet, so the Compose file names no image for it. Use the [recorded demo](https://eclipse-tractusx.github.io/tutorial-resources/tractusx-go-connector-speed-demo/demo/) until it is, or set `GO_CONNECTOR_IMAGE` to an image you have. |
| The chip stays below "4 of 4 ready" | A Tractus-X EDC runtime sometimes starts without its DSP version endpoint. Restart it: `docker compose restart edc-provider` (or `edc-consumer`). |
| `bind: address already in use` | Another program uses one of the ports 8800, 8080, 9080, 11193, 12193 or 18180. Stop it. Another copy of this demo counts too: only one can run at a time. |
| `service "seed" didn't complete successfully` | Start clean: `docker compose down -v`, then `docker compose up --build`. |
| The first race is slow | Normal: caches and connections warm up. Run the race again. |
| The page says it replays measured numbers | The dashboard reaches no connector. Check `docker compose ps`. |
| `Management API V3 has been deprecated` | Harmless: Tractus-X EDC logs it each time its v3 API is called. |

---

[← Options](options.md) · [Home](../index.md) · [Next: Security →](security.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
