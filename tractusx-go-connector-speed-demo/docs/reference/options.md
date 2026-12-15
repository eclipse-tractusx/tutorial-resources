# Options

Set these in front of `docker compose up`:

| Setting | What it does |
|---|---|
| `GO_CONNECTOR_IMAGE=<image>` | the Tractus-X Go connector image to run. Required, with no default: the connector is not published yet, and the pre-release image was provided for the Tractus-X Community Days only. |
| `EDC_TUNED=true` | lowers Tractus-X EDC's state machine wait from 1000 ms to 10 ms, its fastest setting. The seed job writes it once, so run `docker compose down -v` before you change it. |

For example:

```bash
GO_CONNECTOR_IMAGE=<image> EDC_TUNED=true docker compose up --build
```

With `EDC_TUNED=true`, Tractus-X EDC is faster than with its defaults, and still well
behind Go → Go: in our recorded run TX-EDC → TX-EDC dropped from 6.04 s to 2.34 s, against 64 ms
for Go → Go (37×). See the [conclusion](../conclusion.md#tx-edc-tuned-compared-with-its-defaults) for
every pairing.

The dashboard's page also takes two options in its address:

| Address | What it does |
|---|---|
| `http://localhost:8800/?run=1` | starts the race as soon as the page opens |
| `http://localhost:8800/?replay=1` | shows the measured numbers instead of the live dataspace |

---

[← Reference](index.md) · [Home](../index.md) · [Next: Troubleshooting →](troubleshooting.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
